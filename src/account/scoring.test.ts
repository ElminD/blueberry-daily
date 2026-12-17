import { describe, expect, test } from 'vitest';
import { streaksOf, sudokuPoints, wordPoints } from './scoring';

const minutes = (count: number) => count * 60_000;

describe('points', () => {
  test('a fast Sudoku is worth 100 and a slow one still 40', () => {
    expect(sudokuPoints(minutes(3), 'easy')).toBe(100);
    expect(sudokuPoints(minutes(12), 'easy')).toBe(70);
    expect(sudokuPoints(minutes(500), 'easy')).toBe(40);
    expect(sudokuPoints(minutes(9), 'hard')).toBe(100);
  });

  test("Blueberry's Word pays for fewer guesses, and nothing for a miss", () => {
    expect(wordPoints(true, 1, false)).toBe(100);
    expect(wordPoints(true, 6, false)).toBe(40);
    expect(wordPoints(true, 6, true)).toBe(30);
    expect(wordPoints(false, 6, false)).toBe(0);
  });
});

describe('streaks', () => {
  test.each([
    [[], 5, 0, 0],
    [[5], 5, 1, 1],
    [[3, 4], 5, 2, 2],
    [[2, 3], 5, 0, 2],
    [[1, 2, 3, 5], 5, 1, 3],
  ])('days %j on Day %d: %d now, %d at best', (days, today, current, best) => {
    expect(streaksOf(days, today)).toEqual({ current, best });
  });
});
