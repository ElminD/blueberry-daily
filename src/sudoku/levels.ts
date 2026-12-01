// The Sudoku Levels bundled into the app, keyed by day. The files are checked by
// the test suite (src/sudoku/validate.test.ts), so nothing is re-validated here.
import type { SudokuLevel } from './types';

const bundledModules = import.meta.glob<unknown>('/levels/sudoku/day-*.json', { eager: true });

function unwrap(module: unknown): SudokuLevel {
  const m = module as { default?: SudokuLevel } & SudokuLevel;
  return m.default ?? m;
}

/** The Levels in levels/sudoku/, or the given list (for tests), by day. */
export function loadSudokuLevels(levels?: readonly SudokuLevel[]): Map<number, SudokuLevel> {
  const list = levels ?? Object.values(bundledModules).map(unwrap);
  return new Map(list.map((level) => [level.day, level]));
}

/** Only the Levels up to a day, for rehearsals with ?sample. */
export function sudokuLevelsUpTo(levels: ReadonlyMap<number, SudokuLevel>, lastDay: number): Map<number, SudokuLevel> {
  return new Map([...levels].filter(([day]) => day <= lastDay));
}
