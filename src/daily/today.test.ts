import { describe, expect, it } from 'vitest';
import { makeLevel } from '../levels/test-level';
import { generateLevel } from '../sudoku/generate';
import { loadSudokuLevels } from '../sudoku/levels';
import { reduceSudoku, startSudoku } from '../sudoku/play';
import {
  emptyProgress,
  markGreetingSeen,
  recordCompletion,
  recordSudokuCompletion,
  saveInProgress,
  saveSudokuInProgress,
  type Progress,
} from './progress';
import { allNapping, currentStreak, resolveToday, type HomeToday, type Today } from './today';
import { loadLevels } from './levels';
import { playPartway, playThrough } from './test-helpers';

const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);
const sudokuLevels = loadSudokuLevels([generateLevel(1), generateLevel(2), generateLevel(3)]);
const seen = markGreetingSeen(emptyProgress());
const doneAt = new Date(2026, 11, 6, 20);

function complete(progress: Progress, day: number): Progress {
  return recordCompletion(progress, day, playThrough(makeLevel(day)), doneAt);
}

function solveSudoku(progress: Progress, day: number): Progress {
  const level = generateLevel(day);
  let state = startSudoku(level);
  [...level.givens].forEach((ch, cell) => {
    if (ch !== '0') return;
    state = reduceSudoku(state, { type: 'select', cell });
    state = reduceSudoku(state, { type: 'digit', digit: Number(level.solution[cell]) });
  });
  return recordSudokuCompletion(progress, day, state, doneAt);
}

function home(today: Today): HomeToday {
  if (today.kind !== 'home') throw new Error(`expected home, got ${today.kind}`);
  return today;
}

describe('resolveToday: before the Birthday', () => {
  it('shows the countdown the minute before local midnight on the Birthday', () => {
    const today = resolveToday({ now: new Date(2026, 11, 5, 23, 59, 0), levels, sudokuLevels, progress: emptyProgress() });
    expect(today).toEqual({ kind: 'countdown', countdown: { days: 0, hours: 0, minutes: 1, seconds: 0 } });
  });

  it('shows the countdown even with Levels bundled and the greeting flag set', () => {
    expect(resolveToday({ now: new Date(2026, 10, 30, 9), levels, sudokuLevels, progress: seen }).kind).toBe('countdown');
  });
});

describe('resolveToday: the Birthday Greeting', () => {
  it('is due at local midnight on the Birthday, with the home that follows it', () => {
    const today = resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, sudokuLevels, progress: emptyProgress() });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.day).toBe(1);
    expect(today.then.rareAnswers.kind).toBe('play');
    expect(today.then.sudoku.kind).toBe('play');
    expect(today.then.replayable).toEqual([]);
  });

  it('is due on a later day too if she has not opened the app yet', () => {
    const today = resolveToday({ now: new Date(2026, 11, 8, 10), levels, sudokuLevels, progress: emptyProgress() });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.day).toBe(3);
    expect(today.then.replayable.map((r) => r.day)).toEqual([1, 2]);
    expect(today.then.sudokuReplayable.map((r) => r.day)).toEqual([1, 2]);
  });

  it('is not shown again once seen', () => {
    expect(resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, sudokuLevels, progress: seen }).kind).toBe('home');
  });
});

describe('resolveToday: each Game today', () => {
  it("offers both Games' Daily Levels on day 1", () => {
    const today = home(resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, sudokuLevels, progress: seen }));
    expect(today).toMatchObject({ day: 1, replayable: [], sudokuReplayable: [] });
    expect(today.rareAnswers).toEqual({ kind: 'play', level: levels.get(1), resume: null });
    expect(today.sudoku).toEqual({ kind: 'play', level: sudokuLevels.get(1), resume: null });
  });

  it("offers day 2's Levels at local midnight on December 7, with day 1 replayable", () => {
    const progress = solveSudoku(complete(seen, 1), 1);
    const before = home(resolveToday({ now: new Date(2026, 11, 6, 23, 59, 59), levels, sudokuLevels, progress }));
    const after = home(resolveToday({ now: new Date(2026, 11, 7, 0, 0, 0), levels, sudokuLevels, progress }));
    expect(before.rareAnswers.kind).toBe('done');
    expect(before.sudoku.kind).toBe('done');
    expect(after.day).toBe(2);
    expect(after.rareAnswers.kind).toBe('play');
    expect(after.replayable.map((r) => [r.day, r.result?.total !== undefined])).toEqual([[1, true]]);
    expect(after.sudokuReplayable.map((r) => [r.day, r.result !== null])).toEqual([[1, true]]);
  });

  it('marks each Game done on its own', () => {
    const today = home(resolveToday({ now: new Date(2026, 11, 6, 21), levels, sudokuLevels, progress: complete(seen, 1) }));
    expect(today.rareAnswers.kind).toBe('done');
    if (today.rareAnswers.kind === 'done') expect(today.rareAnswers.result.total).toBe(7);
    expect(today.sudoku.kind).toBe('play');
  });

  it('includes resumable in-progress state for today, for each Game', () => {
    const partway = playPartway(makeLevel(2));
    const sudokuPartway = reduceSudoku(startSudoku(generateLevel(2)), { type: 'toggle-notes' });
    let progress = saveInProgress(seen, 2, partway);
    progress = saveSudokuInProgress(progress, 2, sudokuPartway);
    const today = home(resolveToday({ now: new Date(2026, 11, 7, 12), levels, sudokuLevels, progress }));
    expect(today.rareAnswers).toMatchObject({ kind: 'play', resume: partway });
    expect(today.sudoku).toMatchObject({ kind: 'play', resume: sudokuPartway });
  });

  it('does not offer in-progress state that belongs to another day or to a changed Level', () => {
    let progress = saveInProgress(seen, 1, playPartway(makeLevel(1)));
    progress = saveSudokuInProgress(progress, 2, startSudoku({ ...generateLevel(2), givens: generateLevel(1).givens }));
    const today = home(resolveToday({ now: new Date(2026, 11, 7, 12), levels, sudokuLevels, progress }));
    expect(today.rareAnswers).toMatchObject({ kind: 'play', resume: null });
    expect(today.sudoku).toMatchObject({ kind: 'play', resume: null });
  });

  it('marks an earlier Sudoku that was started but not solved', () => {
    const progress = saveSudokuInProgress(seen, 1, startSudoku(generateLevel(1)));
    const today = home(resolveToday({ now: new Date(2026, 11, 7, 12), levels, sudokuLevels, progress }));
    expect(today.sudokuReplayable).toMatchObject([{ day: 1, result: null, started: true }]);
  });
});

describe('resolveToday: napping', () => {
  it('naps only the Game without a Level today, keeping the other one', () => {
    const fewerSudoku = loadSudokuLevels([generateLevel(1)]);
    const today = home(resolveToday({ now: new Date(2026, 11, 7, 8), levels, sudokuLevels: fewerSudoku, progress: seen }));
    expect(today.rareAnswers.kind).toBe('play');
    expect(today.sudoku).toEqual({ kind: 'napping' });
    expect(allNapping(today)).toBe(false);
  });

  it('naps the whole home when neither Game has a Level, with earlier Levels still replayable', () => {
    const progress = complete(seen, 2);
    const today = home(resolveToday({ now: new Date(2026, 11, 9, 8), levels, sudokuLevels, progress }));
    expect(allNapping(today)).toBe(true);
    expect(today.day).toBe(4);
    expect(today.replayable.map((r) => r.day)).toEqual([1, 2, 3]);
    expect(today.replayable.map((r) => r.result !== null)).toEqual([false, true, false]);
  });

  it('naps on the Birthday if no Levels exist at all', () => {
    const today = home(resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels: loadLevels([]), progress: seen }));
    expect(allNapping(today)).toBe(true);
    expect(today).toMatchObject({ day: 1, replayable: [], sudokuReplayable: [] });
  });

  it('lists only Levels that exist, skipping gaps, and never future ones', () => {
    const sparse = loadLevels([makeLevel(1), makeLevel(3), makeLevel(9)]);
    const today = home(resolveToday({ now: new Date(2026, 11, 8, 8), levels: sparse, progress: seen }));
    expect(today.rareAnswers.kind).toBe('play');
    expect(today.replayable.map((r) => r.day)).toEqual([1]);
  });

  it('works long after the Birthday across a year end', () => {
    const today = home(resolveToday({ now: new Date(2027, 2, 14, 12), levels, sudokuLevels, progress: seen }));
    expect(today.day).toBe(99);
    expect(allNapping(today)).toBe(true);
  });
});

describe('currentStreak', () => {
  it('is 0 with nothing completed', () => {
    expect(currentStreak(emptyProgress(), 5)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    let progress = emptyProgress();
    for (const day of [1, 2, 3]) progress = complete(progress, day);
    expect(currentStreak(progress, 3)).toBe(3);
  });

  it('counts a day when either Game was completed', () => {
    let progress = complete(emptyProgress(), 1);
    progress = solveSudoku(progress, 2);
    progress = complete(progress, 3);
    expect(currentStreak(progress, 3)).toBe(3);
  });

  it('still counts a streak ending yesterday while today is not done', () => {
    let progress = emptyProgress();
    for (const day of [1, 2]) progress = complete(progress, day);
    expect(currentStreak(progress, 3)).toBe(2);
  });

  it('is 0 when the last completed day was before yesterday', () => {
    const progress = complete(complete(emptyProgress(), 1), 2);
    expect(currentStreak(progress, 4)).toBe(0);
  });

  it('stops at a gap', () => {
    let progress = emptyProgress();
    for (const day of [1, 3, 4, 5]) progress = complete(progress, day);
    expect(currentStreak(progress, 5)).toBe(3);
  });

  it('ignores later days when counting back from an earlier today', () => {
    let progress = emptyProgress();
    for (const day of [1, 2, 4]) progress = complete(progress, day);
    expect(currentStreak(progress, 2)).toBe(2);
  });
});
