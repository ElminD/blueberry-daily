// Checks Sudoku Level files: the shape, the day's difficulty, Givens that match
// the solution, exactly one solution, and a measured difficulty that matches
// the label. This is the gate for levels/sudoku/ (run by the test suite).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { DIFFICULTIES, difficultyForDay, measureDifficulty } from './difficulty';
import { isSolvedGrid, parseGrid } from './grid';
import { countSolutions } from './solver';
import type { SudokuLevel } from './types';

const LEVEL_KEYS = ['day', 'difficulty', 'givens', 'solution'];
const FILE_NAME = /^day-(\d{3})\.json$/;

export function sudokuFileName(day: number): string {
  return `day-${String(day).padStart(3, '0')}.json`;
}

/** The exact text of a Level file, so the generator's output is stable. */
export function serializeSudokuLevel(level: SudokuLevel): string {
  const { day, difficulty, givens, solution } = level;
  return `${JSON.stringify({ day, difficulty, givens, solution }, null, 2)}\n`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Human-readable problems with one Level; empty means it is good. */
export function validateSudokuLevel(value: unknown): string[] {
  if (!isObject(value)) return ['a Level must be a JSON object'];
  const problems: string[] = [];
  for (const key of Object.keys(value)) {
    if (!LEVEL_KEYS.includes(key)) problems.push(`unexpected key "${key}"`);
  }
  const { day, difficulty, givens, solution } = value;
  if (typeof day !== 'number' || !Number.isSafeInteger(day) || day < 1) {
    problems.push('day must be a whole number from 1');
  }
  if (typeof difficulty !== 'string' || !(DIFFICULTIES as readonly string[]).includes(difficulty)) {
    problems.push(`difficulty must be one of ${DIFFICULTIES.join(', ')}`);
  } else if (typeof day === 'number' && Number.isSafeInteger(day) && day >= 1 && difficulty !== difficultyForDay(day)) {
    problems.push(`difficulty is ${difficulty} but day ${day} should be ${difficultyForDay(day)}`);
  }
  const givenCells = typeof givens === 'string' ? parseGrid(givens) : null;
  if (!givenCells) problems.push('givens must be 81 characters: digits 1 to 9, and 0 or . for empty');
  const solutionCells = typeof solution === 'string' && /^[1-9]{81}$/.test(solution) ? parseGrid(solution) : null;
  if (!solutionCells) problems.push('solution must be 81 digits from 1 to 9');
  else if (!isSolvedGrid(solutionCells)) problems.push('solution repeats a digit in a row, column or box');
  if (problems.length > 0 || !givenCells || !solutionCells) return problems;

  const mismatched = givenCells.findIndex((digit, cell) => digit !== 0 && digit !== solutionCells[cell]);
  if (mismatched !== -1) {
    problems.push(`givens do not match the solution at row ${Math.floor(mismatched / 9) + 1}, column ${(mismatched % 9) + 1}`);
    return problems;
  }
  const solutions = countSolutions(givenCells, 2);
  if (solutions !== 1) {
    problems.push(solutions === 0 ? 'givens have no solution' : 'givens have more than one solution');
    return problems;
  }
  const measured = measureDifficulty(givenCells);
  if (measured !== difficulty) {
    problems.push(`labeled ${String(difficulty)} but measures as ${measured ?? 'none of the difficulties'}`);
  }
  return problems;
}

/**
 * Checks every file in a Sudoku Level folder: names, contents, and days that
 * run from 1 with no gaps. Returns human-readable problems; empty means all good.
 */
export function checkSudokuFolder(folder: string): string[] {
  const label = `levels/${basename(folder)}`;
  if (!existsSync(folder)) return [`${label}: folder does not exist`];
  const problems: string[] = [];
  const days: number[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const where = `${label}/${entry.name}`;
    const match = FILE_NAME.exec(entry.name);
    if (!entry.isFile() || !match) {
      problems.push(`${where}: unexpected entry; the folder may only hold files named day-NNN.json`);
      continue;
    }
    const fileDay = Number(match[1]);
    days.push(fileDay);
    let level: unknown;
    try {
      level = JSON.parse(readFileSync(join(folder, entry.name), 'utf8'));
    } catch (error) {
      problems.push(`${where}: is not valid JSON (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }
    for (const problem of validateSudokuLevel(level)) problems.push(`${where}: ${problem}`);
    if (isObject(level) && level.day !== fileDay) {
      problems.push(`${where}: day is ${JSON.stringify(level.day)} but the file name says day ${fileDay}`);
    }
  }
  const present = new Set(days);
  const last = Math.max(0, ...days);
  const missing = Array.from({ length: last }, (_, i) => i + 1).filter((day) => !present.has(day));
  if (missing.length > 0) problems.push(`${label}: missing ${missing.map(sudokuFileName).join(', ')}`);
  return problems;
}
