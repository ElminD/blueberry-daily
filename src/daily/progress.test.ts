import { describe, expect, it } from 'vitest';
import { selectResults } from '../game/play';
import { makeLevel } from '../levels/test-level';
import { generateLevel } from '../sudoku/generate';
import { reduceSudoku, startSudoku, type SudokuPlayState } from '../sudoku/play';
import {
  LEGACY_PROGRESS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  PROGRESS_VERSION,
  completedDays,
  daysWithACompletion,
  recordSudokuCompletion,
  saveSudokuInProgress,
  sudokuInProgressFor,
  sudokuResultFor,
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
    expect(emptyProgress()).toEqual({
      version: PROGRESS_VERSION,
      greetingSeen: false,
      rareAnswers: { results: {}, inProgress: null },
      sudoku: { results: {}, inProgress: {} },
      word: { results: {} },
      map: { results: {} },
      show: { results: {} },
      games: {},
    });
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
    expect(midReplay.rareAnswers.inProgress).not.toBeNull();
    const replayed = recordCompletion(midReplay, 1, playThrough(level), doneAt);
    expect(replayed.rareAnswers.inProgress).toBeNull();
    expect(resultFor(replayed, 1)).toEqual(resultFor(first, 1));
  });

  it('clears in-progress state on a first completion', () => {
    const midway = saveInProgress(emptyProgress(), 1, playPartway(level));
    expect(recordCompletion(midway, 1, playThrough(level), doneAt).rareAnswers.inProgress).toBeNull();
  });

  it('leaves in-progress state for another day alone', () => {
    const level2 = makeLevel(2);
    const midway = saveInProgress(emptyProgress(), 2, playPartway(level2));
    const after = recordCompletion(midway, 1, playThrough(level), doneAt);
    expect(after.rareAnswers.inProgress?.day).toBe(2);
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
    expect(one.rareAnswers.inProgress?.day).toBe(1);
    expect(two.rareAnswers.inProgress?.day).toBe(2);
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
        rareAnswers: {
          results: { '1': good.rareAnswers.results['1'], '2': { total: 'lots' }, x: good.rareAnswers.results['1'] },
          inProgress: { day: 3, state: 'nope' },
        },
        sudoku: { results: { '1': { elapsedMs: 'fast' } }, inProgress: { '2': { values: [] } } },
      }),
    );
    const loaded = loadProgress(storage);
    expect(loaded.greetingSeen).toBe(true);
    expect(completedDays(loaded)).toEqual([1]);
    expect(loaded.rareAnswers.inProgress).toBeNull();
    expect(loaded.sudoku).toEqual({ results: {}, inProgress: {} });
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

describe('migrating from version 1', () => {
  /** The record the app wrote before Sudoku existed. */
  function versionOne() {
    let progress = markGreetingSeen(emptyProgress());
    progress = recordCompletion(progress, 1, playThrough(level), doneAt);
    progress = saveInProgress(progress, 2, playPartway(makeLevel(2)));
    return { version: 1, greetingSeen: true, results: progress.rareAnswers.results, inProgress: progress.rareAnswers.inProgress };
  }

  it('carries over her Rare Answers scores, part-played Level and greeting', () => {
    const storage = new FakeStorage();
    const old = versionOne();
    storage.setItem(LEGACY_PROGRESS_STORAGE_KEY, JSON.stringify(old));
    const loaded = loadProgress(storage);
    expect(loaded.version).toBe(2);
    expect(loaded.greetingSeen).toBe(true);
    expect(loaded.rareAnswers.results).toEqual(old.results);
    expect(loaded.rareAnswers.inProgress).toEqual(old.inProgress);
    expect(loaded.sudoku).toEqual({ results: {}, inProgress: {} });
  });

  it('writes only the new key and leaves the old record untouched', () => {
    const storage = new FakeStorage();
    const raw = JSON.stringify(versionOne());
    storage.setItem(LEGACY_PROGRESS_STORAGE_KEY, raw);
    saveProgress(storage, loadProgress(storage));
    expect(storage.getItem(LEGACY_PROGRESS_STORAGE_KEY)).toBe(raw);
    expect(JSON.parse(storage.getItem(PROGRESS_STORAGE_KEY)!).version).toBe(2);
  });

  it('prefers the new record once one exists, so the old one is migrated only once', () => {
    const storage = new FakeStorage();
    storage.setItem(LEGACY_PROGRESS_STORAGE_KEY, JSON.stringify(versionOne()));
    saveProgress(storage, emptyProgress());
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });

  it('ignores an old record with an unknown version', () => {
    const storage = new FakeStorage();
    storage.setItem(LEGACY_PROGRESS_STORAGE_KEY, JSON.stringify({ ...versionOne(), version: 7 }));
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });
});

describe('Sudoku progress', () => {
  const sudokuLevel = generateLevel(1);
  const empties = [...sudokuLevel.givens].flatMap((ch, cell) => (ch === '0' ? [cell] : []));

  function partSolved(): SudokuPlayState {
    let state = startSudoku(sudokuLevel);
    state = reduceSudoku(state, { type: 'select', cell: empties[0]! });
    return reduceSudoku(state, { type: 'digit', digit: Number(sudokuLevel.solution[empties[0]!]) });
  }

  function solved(elapsedMs = 300_000): SudokuPlayState {
    let state = reduceSudoku(startSudoku(sudokuLevel), { type: 'tick', elapsedMs });
    for (const cell of empties) {
      state = reduceSudoku(state, { type: 'select', cell });
      state = reduceSudoku(state, { type: 'digit', digit: Number(sudokuLevel.solution[cell]) });
    }
    return state;
  }

  it('keeps a part-solved grid per day, so days never overwrite each other', () => {
    let progress = saveSudokuInProgress(emptyProgress(), 1, partSolved());
    progress = saveSudokuInProgress(progress, 3, startSudoku(sudokuLevel));
    expect(sudokuInProgressFor(progress, 1)).toEqual(partSolved());
    expect(sudokuInProgressFor(progress, 3)).not.toBeNull();
    expect(sudokuInProgressFor(progress, 2)).toBeNull();
  });

  it('records the first solve with its time and clears that day only', () => {
    let progress = saveSudokuInProgress(emptyProgress(), 1, partSolved());
    progress = saveSudokuInProgress(progress, 2, partSolved());
    progress = recordSudokuCompletion(progress, 1, solved(300_000), doneAt);
    expect(sudokuResultFor(progress, 1)).toEqual({ elapsedMs: 300_000, difficulty: 'easy', completedAt: doneAt.toISOString() });
    expect(sudokuInProgressFor(progress, 1)).toBeNull();
    expect(sudokuInProgressFor(progress, 2)).not.toBeNull();
  });

  it('keeps the first solve: a faster replay does not change it, but clears the replay grid', () => {
    const first = recordSudokuCompletion(emptyProgress(), 1, solved(600_000), doneAt);
    expect(recordSudokuCompletion(first, 1, solved(60_000), doneAt)).toBe(first);
    const midReplay = saveSudokuInProgress(first, 1, partSolved());
    const replayed = recordSudokuCompletion(midReplay, 1, solved(60_000), doneAt);
    expect(sudokuResultFor(replayed, 1)?.elapsedMs).toBe(600_000);
    expect(sudokuInProgressFor(replayed, 1)).toBeNull();
  });

  it('ignores unfinished states for completion and finished ones for in-progress', () => {
    const progress = emptyProgress();
    expect(recordSudokuCompletion(progress, 1, partSolved(), doneAt)).toBe(progress);
    expect(saveSudokuInProgress(progress, 1, solved())).toBe(progress);
  });

  it('round-trips through storage', () => {
    const storage = new FakeStorage();
    let progress = recordSudokuCompletion(emptyProgress(), 1, solved(), doneAt);
    progress = saveSudokuInProgress(progress, 2, partSolved());
    saveProgress(storage, progress);
    expect(loadProgress(storage)).toEqual(progress);
  });

  it('counts a day for the streak when either Game was completed', () => {
    let progress = recordCompletion(emptyProgress(), 1, playThrough(level), doneAt);
    progress = recordSudokuCompletion(progress, 1, solved(), doneAt);
    progress = recordSudokuCompletion(progress, 2, solved(), doneAt);
    progress = recordCompletion(progress, 4, playThrough(makeLevel(4)), doneAt);
    expect(daysWithACompletion(progress)).toEqual([1, 2, 4]);
  });
});
