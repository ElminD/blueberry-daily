import { describe, expect, it } from 'vitest';
import { selectResults } from '../game/play';
import { makeLevel } from '../levels/test-level';
import {
  PROGRESS_STORAGE_KEY,
  PROGRESS_VERSION,
  completedDays,
  emptyProgress,
  loadProgress,
  markGreetingSeen,
  recordCompletion,
  resultFor,
  saveInProgress,
  saveProgress,
} from './progress';
import { FakeStorage, playPartway, playThrough } from './test-helpers';

const level = makeLevel(1);
const doneAt = new Date(2026, 11, 6, 20, 30, 0);

describe('emptyProgress', () => {
  it('starts with nothing seen, nothing completed and nothing in progress', () => {
    expect(emptyProgress()).toEqual({ version: PROGRESS_VERSION, greetingSeen: false, results: {}, inProgress: null });
  });
});

describe('markGreetingSeen', () => {
  it('returns a new record with the greeting seen and leaves the old one alone', () => {
    const before = emptyProgress();
    const after = markGreetingSeen(before);
    expect(after.greetingSeen).toBe(true);
    expect(before.greetingSeen).toBe(false);
    expect(markGreetingSeen(after)).toBe(after);
  });
});

describe('recordCompletion', () => {
  it('saves the totals, band, outcomes and completion time of a finished play', () => {
    const state = playThrough(level);
    const results = selectResults(state);
    const progress = recordCompletion(emptyProgress(), 1, state, doneAt);
    const saved = resultFor(progress, 1);
    expect(saved).toEqual({
      total: results.total,
      max: results.max,
      band: results.band,
      outcomes: state.outcomes,
      completedAt: doneAt.toISOString(),
    });
    expect(saved?.outcomes).toHaveLength(level.prompts.length);
  });

  it('does not change the record it was given', () => {
    const before = emptyProgress();
    recordCompletion(before, 1, playThrough(level), doneAt);
    expect(before).toEqual(emptyProgress());
  });

  it('keeps the first completion: a replay never overwrites the score', () => {
    const first = recordCompletion(emptyProgress(), 1, playThrough(level, 0), doneAt);
    const replay = recordCompletion(first, 1, playThrough(level, 10), new Date(2026, 11, 8));
    expect(replay).toBe(first);
    expect(resultFor(replay, 1)).toEqual(resultFor(first, 1));
  });

  it('keeps the first completion even if a replay scored higher', () => {
    const low = recordCompletion(emptyProgress(), 1, playThrough(level, 0), doneAt);
    const high = playThrough(level, 10);
    expect(selectResults(high).total).toBeGreaterThan(selectResults(playThrough(level, 0)).total);
    expect(resultFor(recordCompletion(low, 1, high, new Date(2026, 11, 9)), 1)?.total).toBe(resultFor(low, 1)?.total);
  });

  it('clears the in-progress state of that day, also when the completion is a replay', () => {
    const first = recordCompletion(emptyProgress(), 1, playThrough(level), doneAt);
    const midReplay = saveInProgress(first, 1, playPartway(level));
    expect(midReplay.inProgress).not.toBeNull();
    const replayed = recordCompletion(midReplay, 1, playThrough(level), doneAt);
    expect(replayed.inProgress).toBeNull();
    expect(resultFor(replayed, 1)).toEqual(resultFor(first, 1));
  });

  it('clears in-progress state on a first completion', () => {
    const midway = saveInProgress(emptyProgress(), 1, playPartway(level));
    expect(recordCompletion(midway, 1, playThrough(level), doneAt).inProgress).toBeNull();
  });

  it('leaves in-progress state for another day alone', () => {
    const level2 = makeLevel(2);
    const midway = saveInProgress(emptyProgress(), 2, playPartway(level2));
    const after = recordCompletion(midway, 1, playThrough(level), doneAt);
    expect(after.inProgress?.day).toBe(2);
  });

  it('ignores a state that is not finished', () => {
    const progress = emptyProgress();
    expect(recordCompletion(progress, 1, playPartway(level), doneAt)).toBe(progress);
  });

  it('stores each day separately', () => {
    let progress = recordCompletion(emptyProgress(), 3, playThrough(makeLevel(3)), doneAt);
    progress = recordCompletion(progress, 1, playThrough(level), doneAt);
    expect(completedDays(progress)).toEqual([1, 3]);
    expect(resultFor(progress, 2)).toBeNull();
  });
});

describe('resultFor', () => {
  it('is null for a day without a result, including odd property names', () => {
    expect(resultFor(emptyProgress(), 1)).toBeNull();
    expect(resultFor(emptyProgress(), Number.NaN)).toBeNull();
  });
});

describe('saveInProgress', () => {
  it('remembers one Level at a time, replacing the earlier one', () => {
    const one = saveInProgress(emptyProgress(), 1, playPartway(level));
    const two = saveInProgress(one, 2, playPartway(makeLevel(2)));
    expect(one.inProgress?.day).toBe(1);
    expect(two.inProgress?.day).toBe(2);
  });
});

describe('loadProgress and saveProgress', () => {
  it('round-trips a full record through storage', () => {
    const storage = new FakeStorage();
    let progress = markGreetingSeen(emptyProgress());
    progress = recordCompletion(progress, 1, playThrough(level), doneAt);
    progress = saveInProgress(progress, 2, playPartway(makeLevel(2)));
    expect(saveProgress(storage, progress)).toBe(true);
    expect([...storage.data.keys()]).toEqual([PROGRESS_STORAGE_KEY]);
    expect(loadProgress(storage)).toEqual(progress);
  });

  it('uses one namespaced key', () => {
    expect(PROGRESS_STORAGE_KEY).toMatch(/^blueberry-daily:/);
  });

  it('gives a fresh record when nothing is stored', () => {
    expect(loadProgress(new FakeStorage())).toEqual(emptyProgress());
  });

  it.each([
    ['not JSON', '{oops'],
    ['an empty string', ''],
    ['null', 'null'],
    ['an array', '[]'],
    ['a number', '7'],
    ['a wrong version', JSON.stringify({ ...emptyProgress(), version: 99 })],
    ['no version', JSON.stringify({ greetingSeen: true, results: {}, inProgress: null })],
  ])('gives a fresh record for %s', (_name, raw) => {
    const storage = new FakeStorage();
    storage.setItem(PROGRESS_STORAGE_KEY, raw);
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });

  it('drops malformed results and in-progress state but keeps the rest', () => {
    const good = recordCompletion(emptyProgress(), 1, playThrough(level), doneAt);
    const storage = new FakeStorage();
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: PROGRESS_VERSION,
        greetingSeen: true,
        results: { '1': good.results['1'], '2': { total: 'lots' }, x: good.results['1'] },
        inProgress: { day: 3, state: 'nope' },
      }),
    );
    const loaded = loadProgress(storage);
    expect(loaded.greetingSeen).toBe(true);
    expect(completedDays(loaded)).toEqual([1]);
    expect(loaded.inProgress).toBeNull();
  });

  it('gives a fresh record when reading throws or storage is missing', () => {
    const throwing = {
      getItem(): string | null {
        throw new Error('SecurityError');
      },
      setItem(): void {},
    };
    expect(loadProgress(throwing)).toEqual(emptyProgress());
    expect(loadProgress(null)).toEqual(emptyProgress());
    expect(loadProgress(undefined)).toEqual(emptyProgress());
  });

  it('reports a failed write as false instead of throwing', () => {
    const full = {
      getItem: () => null,
      setItem(): void {
        throw new Error('QuotaExceededError');
      },
    };
    expect(saveProgress(full, emptyProgress())).toBe(false);
    expect(saveProgress(null, emptyProgress())).toBe(false);
  });
});
