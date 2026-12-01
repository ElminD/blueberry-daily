// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, test } from 'vitest';
import { generateLevel } from './generate';
import { checkSudokuFolder, serializeSudokuLevel, sudokuFileName, validateSudokuLevel } from './validate';

const SUDOKU_FOLDER = fileURLToPath(new URL('../../levels/sudoku', import.meta.url));

// The gate for Sudoku Levels: every committed file passes, days run from 1 with no gaps.
test('every Sudoku Level in levels/sudoku/ is valid, unique, and has its weekday difficulty', () => {
  expect(checkSudokuFolder(SUDOKU_FOLDER)).toEqual([]);
});

test('the committed files are exactly what the generator makes (reruns give identical files)', () => {
  for (const day of [1, 2, 7, 30, 120]) {
    expect(readFileSync(join(SUDOKU_FOLDER, sudokuFileName(day)), 'utf8')).toBe(serializeSudokuLevel(generateLevel(day)));
  }
});

describe('validateSudokuLevel', () => {
  const good = generateLevel(3);

  it('accepts a generated Level', () => {
    expect(validateSudokuLevel(good)).toEqual([]);
    expect(validateSudokuLevel({ ...good, givens: good.givens.replace(/0/g, '.') })).toEqual([]);
  });

  it('rejects the wrong shape', () => {
    expect(validateSudokuLevel(null)).toEqual(['a Level must be a JSON object']);
    expect(validateSudokuLevel({ ...good, extra: 1 })).toContain('unexpected key "extra"');
    expect(validateSudokuLevel({ ...good, day: 0 })).toContain('day must be a whole number from 1');
    expect(validateSudokuLevel({ ...good, givens: '123' })[0]).toMatch(/^givens must be 81/);
    expect(validateSudokuLevel({ ...good, solution: good.solution.replace('1', '0') })[0]).toMatch(/^solution must be/);
  });

  it('rejects a difficulty that is not the weekday one', () => {
    expect(validateSudokuLevel({ ...good, difficulty: 'hard' })).toEqual(['difficulty is hard but day 3 should be easy']);
  });

  it('rejects Givens that disagree with the solution', () => {
    const at = good.givens.search(/[1-9]/);
    const wrong = String((Number(good.givens[at]) % 9) + 1);
    const givens = good.givens.slice(0, at) + wrong + good.givens.slice(at + 1);
    expect(validateSudokuLevel({ ...good, givens })[0]).toMatch(/^givens do not match the solution/);
  });

  it('rejects a solution that breaks the rules', () => {
    const solution = good.solution[1] + good.solution[0] + good.solution.slice(2);
    expect(validateSudokuLevel({ ...good, solution, givens: '0'.repeat(81) })).toContain(
      'solution repeats a digit in a row, column or box',
    );
  });

  it('rejects Givens with more than one solution', () => {
    expect(validateSudokuLevel({ ...good, givens: '0'.repeat(81) })).toEqual(['givens have more than one solution']);
  });

  it('rejects a Level whose measured difficulty does not match its label', () => {
    // Fill in the whole grid but one cell: far too many Givens for easy.
    const givens = '0' + good.solution.slice(1);
    expect(validateSudokuLevel({ ...good, givens })).toEqual(['labeled easy but measures as none of the difficulties']);
  });
});

describe('checkSudokuFolder', () => {
  let root: string;
  let folder: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'blueberry-sudoku-'));
    folder = join(root, 'sudoku');
    mkdirSync(folder);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('reports gaps, odd files and a day that disagrees with its file name', () => {
    writeFileSync(join(folder, sudokuFileName(1)), serializeSudokuLevel(generateLevel(1)));
    writeFileSync(join(folder, sudokuFileName(3)), serializeSudokuLevel(generateLevel(2)));
    writeFileSync(join(folder, 'notes.txt'), 'hi');
    expect(checkSudokuFolder(folder)).toEqual([
      'levels/sudoku/day-003.json: day is 2 but the file name says day 3',
      'levels/sudoku/notes.txt: unexpected entry; the folder may only hold files named day-NNN.json',
      'levels/sudoku: missing day-002.json',
    ]);
  });

  it('reports a missing folder', () => {
    expect(checkSudokuFolder(join(root, 'nope'))).toEqual(['levels/nope: folder does not exist']);
  });
});
