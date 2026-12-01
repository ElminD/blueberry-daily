// Today for the Games that keep their own saves (Blueberry's Word, Where's Blueberry?, The Blueberry Show).
import { describe, expect, it } from 'vitest';
import { resultOf } from '../word/rules';
import { loadLevels } from './levels';
import { emptyProgress, markGreetingSeen, recordWordCompletion, type Progress } from './progress';
import { allNapping, currentStreak, resolveToday, type DaySource, type HomeToday } from './today';

const seen = markGreetingSeen(emptyProgress());
const noLevels = loadLevels([]);
const doneAt = new Date(2026, 11, 6, 20);

function source(lastDay: number, started: number[] = []): DaySource {
  return { has: (day) => day >= 1 && day <= lastDay, started: (day) => started.includes(day) };
}

function homeOn(dayOfMonth: number, progress: Progress, sources: { word?: DaySource; map?: DaySource; show?: DaySource }): HomeToday {
  const today = resolveToday({ now: new Date(2026, 11, dayOfMonth, 9), levels: noLevels, progress, ...sources });
  if (today.kind !== 'home') throw new Error(`expected home, got ${today.kind}`);
  return today;
}

function solvedWord(progress: Progress, day: number): Progress {
  const result = resultOf({ day, answer: 'crane' }, { guesses: ['crane'], hintPosition: null })!;
  return recordWordCompletion(progress, day, result, ['crane'], doneAt);
}

describe('resolveToday: Games with their own saves', () => {
  it('offers each Game that has a Level today, started or not', () => {
    const home = homeOn(8, seen, { word: source(999, [3]), map: source(120), show: source(14, [2]) });
    expect(home.day).toBe(3);
    expect(home.word).toEqual({ kind: 'play', started: true });
    expect(home.map).toEqual({ kind: 'play', started: false });
    expect(home.show).toEqual({ kind: 'play', started: false });
  });

  it('marks a day done from the progress record, whatever is saved', () => {
    const home = homeOn(8, solvedWord(seen, 3), { word: source(999, [3]) });
    expect(home.word.kind).toBe('done');
  });

  it('lists earlier days with a result, started or not played', () => {
    const home = homeOn(9, solvedWord(seen, 1), { word: source(999, [2]) });
    expect(home.wordReplayable.map(({ day, result, started }) => [day, result !== null, started])).toEqual([
      [1, true, false],
      [2, false, true],
      [3, false, false],
    ]);
  });

  it('naps a Game whose Levels have run out, keeping its earlier days and the others', () => {
    const home = homeOn(21, seen, { word: source(999), show: source(14) });
    expect(home.show).toEqual({ kind: 'napping' });
    expect(home.showReplayable).toHaveLength(14);
    expect(home.word.kind).toBe('play');
    expect(allNapping(home)).toBe(false);
  });

  it('naps everything only when every Game has no Level', () => {
    const home = homeOn(21, seen, { show: source(14) });
    expect(allNapping(home)).toBe(true);
    expect(home.word).toEqual({ kind: 'napping' });
    expect(home.wordReplayable).toEqual([]);
  });

  it('counts a day with only a word finished for the streak', () => {
    const progress = solvedWord(solvedWord(seen, 1), 2);
    expect(currentStreak(progress, 3)).toBe(2);
  });
});
