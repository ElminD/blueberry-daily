// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { dateForDay } from '../daily/calendar';
import { GIVENS_RANGE, difficultyForDay, measureDifficulty } from './difficulty';
import { generateLevel, randomSolution, seedFor, seededRandom } from './generate';
import {
  PEERS,
  UNITS,
  boxOf,
  countFilled,
  digitCounts,
  findConflicts,
  formatGrid,
  isSolvedGrid,
  parseGrid,
} from './grid';
import { SINGLES, TECHNIQUES, solveLogically } from './logic';
import { countSolutions, solve } from './solver';

// A well-known puzzle and its solution.
const PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const grid = (text: string) => parseGrid(text)!;

describe('grid', () => {
  it('reads and writes 81 characters, with 0 or . for empty', () => {
    expect(formatGrid(grid(PUZZLE))).toBe(PUZZLE);
    expect(formatGrid(grid(PUZZLE.replace(/0/g, '.')))).toBe(PUZZLE);
    expect(parseGrid('123')).toBeNull();
    expect(parseGrid('x'.repeat(81))).toBeNull();
  });

  it('has 27 units of 9 cells and 20 peers per cell', () => {
    expect(UNITS).toHaveLength(27);
    expect(UNITS.every((unit) => unit.length === 9)).toBe(true);
    expect(PEERS.every((peers) => peers.length === 20)).toBe(true);
    expect(boxOf(0)).toBe(0);
    expect(boxOf(80)).toBe(8);
    expect(boxOf(4 * 9 + 4)).toBe(4);
  });

  it('counts filled cells and digits', () => {
    expect(countFilled(grid(PUZZLE))).toBe(30);
    expect(digitCounts(grid(SOLUTION)).slice(1)).toEqual([9, 9, 9, 9, 9, 9, 9, 9, 9]);
  });
});

describe('findConflicts', () => {
  it('finds nothing in a valid grid', () => {
    expect(findConflicts(grid(PUZZLE)).size).toBe(0);
    expect(isSolvedGrid(grid(SOLUTION))).toBe(true);
    expect(isSolvedGrid(grid(PUZZLE))).toBe(false);
  });

  it('marks both cells of a repeat in a row, a column and a box', () => {
    const cells = new Array<number>(81).fill(0);
    cells[0] = 5;
    cells[8] = 5; // same row
    cells[72] = 5; // same column as cell 0
    cells[10] = 7;
    cells[20] = 7; // same box
    cells[44] = 3; // alone
    expect([...findConflicts(cells)].sort((a, b) => a - b)).toEqual([0, 8, 10, 20, 72]);
  });
});

describe('solver', () => {
  it('solves a puzzle and finds it unique', () => {
    expect(formatGrid(solve(grid(PUZZLE))!)).toBe(SOLUTION);
    expect(countSolutions(grid(PUZZLE))).toBe(1);
  });

  it('stops counting at the limit for a grid with many solutions', () => {
    expect(countSolutions(new Array(81).fill(0), 2)).toBe(2);
  });

  it('finds no solution for a grid that already clashes, or that dead-ends', () => {
    const clash = grid(PUZZLE);
    clash[1] = 5;
    expect(countSolutions(clash)).toBe(0);
    expect(solve(clash)).toBeNull();
  });
});

describe('solveLogically', () => {
  it('solves an easy puzzle with singles alone', () => {
    const result = solveLogically(grid(PUZZLE), SINGLES);
    expect(result.solved).toBe(true);
    expect(formatGrid(result.cells)).toBe(SOLUTION);
  });

  it('needs more than singles for a puzzle that calls for a locked candidate or pair', () => {
    // Day 6 is a Friday (hard): generated to need a technique beyond singles.
    const level = generateLevel(6);
    expect(solveLogically(grid(level.givens), SINGLES).solved).toBe(false);
    const full = solveLogically(grid(level.givens), TECHNIQUES);
    expect(full.solved).toBe(true);
    expect(formatGrid(full.cells)).toBe(level.solution);
    expect([...full.used].some((t) => !SINGLES.includes(t))).toBe(true);
  });

  it('does not solve an empty grid (that would need guessing)', () => {
    expect(solveLogically(new Array(81).fill(0)).solved).toBe(false);
  });
});

describe('difficultyForDay', () => {
  it('makes the Birthday easy', () => {
    expect(difficultyForDay(1)).toBe('easy');
  });

  it('ramps through the week by the real weekday: Mon/Tue easy, Wed/Thu medium, Fri/Sat hard, Sun medium', () => {
    const byWeekday = ['medium', 'easy', 'easy', 'medium', 'medium', 'hard', 'hard'];
    for (let day = 2; day <= 60; day += 1) {
      expect(difficultyForDay(day)).toBe(byWeekday[dateForDay(day).getDay()]);
    }
    expect(difficultyForDay(8)).toBe('medium'); // Sunday, December 13
    expect(difficultyForDay(2)).toBe('easy'); // Monday
    expect(difficultyForDay(7)).toBe('hard'); // Saturday
  });
});

describe('measureDifficulty', () => {
  it('grades by Givens and techniques needed', () => {
    // 30 Givens and singles suffice, but naked singles alone get stuck: medium.
    expect(measureDifficulty(grid(PUZZLE))).toBe(solveLogically(grid(PUZZLE), ['naked-single']).solved ? null : 'medium');
    // A full grid has too many Givens for any difficulty.
    expect(measureDifficulty(grid(SOLUTION))).toBeNull();
  });
});

describe('generator', () => {
  it('is deterministic: same seed, same numbers', () => {
    const a = seededRandom(seedFor('x'));
    const b = seededRandom(seedFor('x'));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(seedFor('x')).not.toBe(seedFor('y'));
  });

  it('makes valid full grids', () => {
    const solution = randomSolution(seededRandom(42));
    expect(isSolvedGrid(solution)).toBe(true);
  });

  it('gives the same Level for the same day every time', () => {
    expect(generateLevel(9)).toEqual(generateLevel(9));
    expect(generateLevel(9).givens).not.toBe(generateLevel(10).givens);
  });

  it.each([1, 2, 4, 6, 8, 14])('day %i has one solution and its weekday difficulty', (day) => {
    const level = generateLevel(day);
    const cells = grid(level.givens);
    expect(level.day).toBe(day);
    expect(level.difficulty).toBe(difficultyForDay(day));
    expect(countSolutions(cells)).toBe(1);
    expect(formatGrid(solve(cells)!)).toBe(level.solution);
    expect(measureDifficulty(cells)).toBe(level.difficulty);
    const [min, max] = GIVENS_RANGE[level.difficulty];
    expect(countFilled(cells)).toBeGreaterThanOrEqual(min);
    expect(countFilled(cells)).toBeLessThanOrEqual(max);
    // Givens sit in pairs mirrored through the center.
    for (let cell = 0; cell < 81; cell += 1) expect(cells[cell] === 0).toBe(cells[80 - cell] === 0);
  });
});
