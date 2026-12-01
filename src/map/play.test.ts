import { describe, expect, test } from 'vitest';
import { mapLevelResult, mapPlayReducer, restoreMapProgress, serializeMapProgress, startMapLevel, type MapPlayAction, type MapPlayState } from './play';
import { sampleMapLevel } from './test-level';

const level = sampleMapLevel(3);

function run(actions: MapPlayAction[], from: MapPlayState = startMapLevel(level)): MapPlayState {
  return actions.reduce((state, action) => mapPlayReducer(level, state, action), from);
}

/** Pin exactly on each place, confirm, and move on. */
function perfectRound(): MapPlayAction[] {
  return level.places.flatMap((place): MapPlayAction[] => [
    { type: 'pin', at: { lon: place.lon, lat: place.lat } },
    { type: 'confirm' },
    { type: 'next' },
  ]);
}

describe('mapPlayReducer', () => {
  test('starts on the first place with no pin', () => {
    expect(startMapLevel(level)).toEqual({ day: 3, index: 0, phase: 'guessing', pin: null, results: [] });
  });

  test('a pin can be moved before confirming; only the last one counts', () => {
    const place = level.places[0]!;
    const state = run([
      { type: 'pin', at: { lon: 0, lat: 0 } },
      { type: 'pin', at: { lon: place.lon, lat: place.lat } },
      { type: 'confirm' },
    ]);
    expect(state.phase).toBe('revealed');
    expect(state.results).toHaveLength(1);
    expect(state.results[0]!.points).toBe(100);
    expect(state.results[0]!.distanceKm).toBeCloseTo(0, 9);
  });

  test('confirm needs a pin', () => {
    const state = run([{ type: 'confirm' }]);
    expect(state).toEqual(startMapLevel(level));
  });

  test('pins are ignored during the reveal, and confirm cannot score twice', () => {
    const state = run([{ type: 'pin', at: { lon: 10, lat: 10 } }, { type: 'confirm' }]);
    const again = run([{ type: 'pin', at: { lon: 50, lat: 50 } }, { type: 'confirm' }], state);
    expect(again).toBe(state);
  });

  test('next only works on the reveal', () => {
    expect(run([{ type: 'next' }])).toEqual(startMapLevel(level));
  });

  test('a far-off guess scores 0 and records the distance', () => {
    const place = level.places[0]!;
    const state = run([{ type: 'pin', at: { lon: place.lon > 0 ? place.lon - 179 : place.lon + 179, lat: -place.lat } }, { type: 'confirm' }]);
    expect(state.results[0]!.points).toBe(0);
    expect(state.results[0]!.distanceKm).toBeGreaterThan(10_000);
  });

  test('finishes after the last place with every result in order', () => {
    const state = run(perfectRound());
    expect(state.phase).toBe('finished');
    expect(state.results.map((result) => result.place)).toEqual(level.places);
    const result = mapLevelResult(level, state.results);
    expect(result).toMatchObject({ day: 3, total: 500, max: 500, band: 'great' });
  });

  test('keeps pins on the map', () => {
    const state = run([{ type: 'pin', at: { lon: 200, lat: -95 } }]);
    expect(state.pin).toEqual({ lon: 180, lat: -90 });
  });
});

describe('saving a Level in progress', () => {
  test('a fresh Level restores to its start', () => {
    expect(restoreMapProgress(serializeMapProgress(startMapLevel(level)), level)).toEqual(startMapLevel(level));
  });

  test('restores on the reveal of the last confirmed place, with scores recomputed', () => {
    const actions = perfectRound().slice(0, 5); // two places confirmed, the second one revealed
    const state = run(actions);
    const restored = restoreMapProgress(serializeMapProgress(state), level);
    expect(restored).toEqual(state);
  });

  test('restoring after moving on also lands on the last reveal, so Next continues', () => {
    const state = run(perfectRound().slice(0, 6)); // two confirmed, now guessing the third
    const restored = restoreMapProgress(serializeMapProgress(state), level)!;
    expect(restored.phase).toBe('revealed');
    expect(restored.index).toBe(1);
    expect(mapPlayReducer(level, restored, { type: 'next' })).toEqual({ ...state, pin: null });
  });

  test('a fully confirmed Level restores to the last reveal, ready to finish', () => {
    const state = run(perfectRound().slice(0, -1));
    const restored = restoreMapProgress(serializeMapProgress(state), level)!;
    expect(mapPlayReducer(level, restored, { type: 'next' }).phase).toBe('finished');
  });

  test('ignores another day, broken text and tampered data', () => {
    const saved = serializeMapProgress(run(perfectRound().slice(0, 2)));
    expect(restoreMapProgress(saved, sampleMapLevel(4))).toBeNull();
    expect(restoreMapProgress(null, level)).toBeNull();
    expect(restoreMapProgress('{oops', level)).toBeNull();
    expect(restoreMapProgress(JSON.stringify({ v: 1, day: 3, guesses: [{ lon: 500, lat: 0 }] }), level)).toBeNull();
    expect(restoreMapProgress(JSON.stringify({ v: 2, day: 3, guesses: [] }), level)).toBeNull();
    const tooMany = Array.from({ length: 6 }, () => ({ lon: 0, lat: 0 }));
    expect(restoreMapProgress(JSON.stringify({ v: 1, day: 3, guesses: tooMany }), level)).toBeNull();
  });
});
