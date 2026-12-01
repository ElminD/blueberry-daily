import { expect, test } from 'vitest';
import { reduceShow, startShow, type ShowEvent, type ShowState } from './play';
import {
  clearShowState,
  loadShowState,
  restoreShowState,
  saveShowState,
  serializeShowState,
  SHOW_STORAGE_KEY,
  type ShowStorage,
} from './storage';
import { makeShowLevel } from './test-level';

const level = makeShowLevel(2);

function run(events: ShowEvent[]): ShowState {
  return events.reduce((s, e) => reduceShow(level, s, e), startShow(level));
}

function fakeStorage(): ShowStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const allNine: ShowEvent[] = [{ type: 'start' }];
for (let c = 0; c < 3; c += 1) for (let r = 0; r < 3; r += 1) allNine.push({ type: 'open', column: c, row: r }, { type: 'double-wager', amount: 100 * (r + 1) }, { type: 'answer', choice: 0 }, { type: 'next' });

test('every phase round-trips', () => {
  const states = [
    startShow(level),
    run([{ type: 'start' }]),
    run([{ type: 'start' }, { type: 'open', column: 0, row: 1 }]),
    run([{ type: 'start' }, { type: 'open', column: 0, row: 1 }, { type: 'answer', choice: 2 }]),
    run(allNine),
    run([...allNine, { type: 'wager', amount: 600 }]),
    run([...allNine, { type: 'wager', amount: 600 }, { type: 'answer', choice: 1 }]),
    run([...allNine, { type: 'wager', amount: 600 }, { type: 'answer', choice: 1 }, { type: 'next' }]),
  ];
  expect(states.map((s) => s.phase)).toEqual(['intro', 'board', 'clue', 'reveal', 'wager', 'final', 'final-reveal', 'finished']);
  for (const state of states) {
    expect(restoreShowState(serializeShowState(state), level)).toEqual(state);
  }
});

test('a save for another day, or a broken save, is dropped', () => {
  const state = run([{ type: 'start' }]);
  expect(restoreShowState(serializeShowState(state), makeShowLevel(3))).toBeNull();
  expect(restoreShowState('not json', level)).toBeNull();
  expect(restoreShowState('', level)).toBeNull();
  expect(restoreShowState(null, level)).toBeNull();
  expect(restoreShowState(JSON.stringify({ version: 99, state }), level)).toBeNull();
  const bad = (patch: Partial<Record<keyof ShowState, unknown>>) =>
    restoreShowState(JSON.stringify({ version: 1, state: { ...state, ...patch } }), level);
  expect(bad({ phase: 'dancing' })).toBeNull();
  expect(bad({ picks: { '9-9': 0 } })).toBeNull();
  expect(bad({ picks: { '0-0': 7 } })).toBeNull();
  expect(bad({ phase: 'clue', current: null })).toBeNull();
  expect(bad({ phase: 'wager' })).toBeNull();
  expect(bad({ phase: 'final', wager: null })).toBeNull();
});

test('save, load and clear through storage', () => {
  const storage = fakeStorage();
  expect(loadShowState(storage, level)).toBeNull();
  const state = run([{ type: 'start' }, { type: 'open', column: 2, row: 0 }]);
  saveShowState(storage, state);
  expect(storage.data.has(SHOW_STORAGE_KEY)).toBe(true);
  expect(loadShowState(storage, level)).toEqual(state);
  clearShowState(storage);
  expect(loadShowState(storage, level)).toBeNull();
});

test('storage that throws or is missing never breaks play', () => {
  const throwing: ShowStorage = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('full');
    },
  };
  const state = startShow(level);
  expect(() => saveShowState(throwing, state)).not.toThrow();
  expect(loadShowState(throwing, level)).toBeNull();
  expect(() => clearShowState(throwing)).not.toThrow();
  expect(loadShowState(null, level)).toBeNull();
  expect(() => saveShowState(null, state)).not.toThrow();
});
