import type { Difficulty } from './difficulty';

/** One Sudoku Level, as stored in levels/sudoku/day-NNN.json. */
export interface SudokuLevel {
  day: number;
  difficulty: Difficulty;
  /** 81 characters in row order: the Givens as digits, 0 (or ".") for an empty cell. */
  givens: string;
  /** 81 digits in row order: the one solution. */
  solution: string;
}
