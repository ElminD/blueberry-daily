// Progress for Blueberry's Word, Where's Blueberry? and The Blueberry Show.
import { describe, expect, it } from 'vitest';
import { mapLevelResult, scoreGuess as scoreMapGuess } from '../map/play';
import { sampleMapLevel } from '../map/test-level';
import { reduceShow, showResult, startShow, type ShowEvent, type ShowResult } from '../show/play';
import { makeShowLevel } from '../show/test-level';
import { resultOf, type WordResult } from '../word/rules';
import {
  PROGRESS_STORAGE_KEY,
  PROGRESS_VERSION,
  daysWithACompletion,
  emptyProgress,
  loadProgress,
  mapResultFor,
  recordCompletion,
  recordMapCompletion,
  recordShowCompletion,
  recordWordCompletion,
  saveProgress,
  showResultFor,
  wordResultFor,
} from './progress';
import { FakeStorage, playThrough } from './test-helpers';
import { makeLevel } from '../levels/test-level';

const doneAt = new Date(2026, 11, 6, 20, 30, 0);

function wordResult(day: number, guesses: string[], hint: number | null = null): WordResult {
  return resultOf({ day, answer: 'crane' }, { guesses, hintPosition: hint })!;
}

function mapResult(day: number, offset: number) {
  const level = sampleMapLevel(day);
  return mapLevelResult(
    level,
    level.places.map((place) => scoreMapGuess(place, { lon: place.lon + offset, lat: place.lat })),
  );
}

function finishedShow(day: number, right: boolean): ShowResult {
  const level = makeShowLevel(day);
  const events: ShowEvent[] = [{ type: 'start' }];
  for (let c = 0; c < 3; c += 1) {
    for (let r = 0; r < 3; r += 1) events.push({ type: 'open', column: c, row: r }, { type: 'double-wager', amount: 100 * (r + 1) }, { type: 'answer', choice: right ? 0 : 2 }, { type: 'next' });
  }
  events.push({ type: 'wager', amount: 0 }, { type: 'answer', choice: 0 }, { type: 'next' });
  const state = events.reduce((s, e) => reduceShow(level, s, e), startShow(level));
  const result = showResult(level, state);
  if (!result) throw new Error(`show did not finish: ${state.phase}`);
  return result;
}

describe("Blueberry's Word progress", () => {
  it('records the first finish with her guesses and keeps it over a replay', () => {
    const first = recordWordCompletion(emptyProgress(), 3, wordResult(3, ['slate', 'crane'], 0), ['slate', 'crane'], doneAt);
    expect(wordResultFor(first, 3)).toEqual({
      answer: 'crane',
      guesses: ['slate', 'crane'],
      solved: true,
      guessesUsed: 2,
      hintUsed: true,
      band: expect.any(String),
      completedAt: doneAt.toISOString(),
    });
    const replay = recordWordCompletion(first, 3, wordResult(3, ['crane']), ['crane'], doneAt);
    expect(replay).toBe(first);
    expect(wordResultFor(first, 4)).toBeNull();
  });
});

describe("Where's Blueberry? progress", () => {
  it('records the first finish with every place and keeps it over a better replay', () => {
    const first = recordMapCompletion(emptyProgress(), 2, mapResult(2, 20), doneAt);
    const saved = mapResultFor(first, 2)!;
    expect(saved.total).toBe(mapResult(2, 20).total);
    expect(saved.max).toBe(500);
    expect(saved.places).toHaveLength(5);
    expect(recordMapCompletion(first, 2, mapResult(2, 0), doneAt)).toBe(first);
  });
});

describe('The Blueberry Show progress', () => {
  it('records the first finish and keeps it over a replay', () => {
    const first = recordShowCompletion(emptyProgress(), 1, finishedShow(1, false), doneAt);
    expect(showResultFor(first, 1)).toEqual({ ...finishedShow(1, false), completedAt: doneAt.toISOString() });
    expect(recordShowCompletion(first, 1, finishedShow(1, true), doneAt)).toBe(first);
  });
});

describe('loading the newer Games', () => {
  it('round-trips their results through storage', () => {
    const storage = new FakeStorage();
    let progress = recordWordCompletion(emptyProgress(), 1, wordResult(1, ['crane']), ['crane'], doneAt);
    progress = recordMapCompletion(progress, 1, mapResult(1, 5), doneAt);
    progress = recordShowCompletion(progress, 1, finishedShow(1, true), doneAt);
    saveProgress(storage, progress);
    expect(loadProgress(storage)).toEqual(progress);
  });

  it('loads a version 2 record from before these Games with their sections empty', () => {
    const storage = new FakeStorage();
    const old = recordCompletion(emptyProgress(), 1, playThrough(makeLevel(1)), doneAt);
    const { word: _w, map: _m, show: _s, ...withoutNewGames } = old;
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(withoutNewGames));
    const loaded = loadProgress(storage);
    expect(loaded.version).toBe(PROGRESS_VERSION);
    expect(loaded.rareAnswers).toEqual(old.rareAnswers);
    expect(loaded.word).toEqual({ results: {} });
    expect(loaded.map).toEqual({ results: {} });
    expect(loaded.show).toEqual({ results: {} });
  });

  it('drops malformed entries and keeps good ones', () => {
    const storage = new FakeStorage();
    const good = recordWordCompletion(emptyProgress(), 2, wordResult(2, ['crane']), ['crane'], doneAt);
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        ...good,
        word: { results: { ...good.word.results, 3: { answer: 'crane' }, x: good.word.results['2'] } },
        map: { results: { 1: { total: 'lots' } } },
        show: 'broken',
      }),
    );
    const loaded = loadProgress(storage);
    expect(Object.keys(loaded.word.results)).toEqual(['2']);
    expect(loaded.map.results).toEqual({});
    expect(loaded.show.results).toEqual({});
  });
});

describe('the streak with every Game', () => {
  it('counts a day when any one Game was completed', () => {
    let progress = recordWordCompletion(emptyProgress(), 1, wordResult(1, ['crane']), ['crane'], doneAt);
    progress = recordMapCompletion(progress, 2, mapResult(2, 0), doneAt);
    progress = recordShowCompletion(progress, 3, finishedShow(3, true), doneAt);
    progress = recordShowCompletion(progress, 1, finishedShow(1, true), doneAt);
    expect(daysWithACompletion(progress)).toEqual([1, 2, 3]);
  });
});
