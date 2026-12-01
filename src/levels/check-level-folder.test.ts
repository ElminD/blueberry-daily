// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { checkLevelFolder, levelFileName } from './check-level-folder';
import { makeLevel } from './test-level';

let root: string;
let folder: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'blueberry-levels-'));
  folder = join(root, 'levels');
  mkdirSync(folder);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function writeFile(name: string, content: string): void {
  writeFileSync(join(folder, name), content);
}

function writeLevels(...days: number[]): void {
  for (const day of days) writeFile(levelFileName(day), JSON.stringify(makeLevel(day), null, 2));
}

describe('levelFileName', () => {
  test.each([
    [1, 'day-001.json'],
    [42, 'day-042.json'],
    [365, 'day-365.json'],
  ])('names day %i %s', (day, name) => {
    expect(levelFileName(day)).toBe(name);
  });
});

describe('checkLevelFolder', () => {
  test('accepts an empty folder', () => {
    expect(checkLevelFolder(folder)).toEqual([]);
  });

  test('accepts a folder with only .gitkeep', () => {
    writeFile('.gitkeep', '');
    expect(checkLevelFolder(folder)).toEqual([]);
  });

  test('accepts an unbroken run of valid Levels', () => {
    writeFile('.gitkeep', '');
    writeLevels(1, 2, 3);
    expect(checkLevelFolder(folder)).toEqual([]);
  });

  test('rejects a missing folder', () => {
    expect(checkLevelFolder(join(root, 'nope'))).toEqual(['nope: folder does not exist']);
  });

  test('rejects a gap in the days', () => {
    writeLevels(1, 2, 4);
    expect(checkLevelFolder(folder)).toEqual([
      'levels: missing day-003.json; days must run from 1 to 4 with no gaps',
    ]);
  });

  test('rejects days that do not start at 1', () => {
    writeLevels(2, 3);
    expect(checkLevelFolder(folder)).toEqual([
      'levels: missing day-001.json; days must run from 1 to 3 with no gaps',
    ]);
  });

  test('rejects a file whose name does not match its day', () => {
    writeLevels(1);
    writeFile('day-002.json', JSON.stringify(makeLevel(3)));
    expect(checkLevelFolder(folder)).toEqual([
      'levels/day-002.json: day is 3 but the file name says day 2; it should be named day-003.json',
    ]);
  });

  test('rejects two files with the same day', () => {
    writeLevels(1);
    writeFile('day-002.json', JSON.stringify(makeLevel(1)));
    const problems = checkLevelFolder(folder);
    expect(problems).toContain('levels/day-002.json: day 1 is also used by levels/day-001.json');
  });

  test('rejects an invalid Level and says which file and where', () => {
    const level = makeLevel(1);
    level.prompts.pop();
    writeFile('day-001.json', JSON.stringify(level));
    expect(checkLevelFolder(folder)).toEqual([
      'levels/day-001.json: Level: has 6 Prompts, it needs exactly 7',
    ]);
  });

  test('rejects a file that is not valid JSON', () => {
    writeFile('day-001.json', '{ "day": 1, ');
    const problems = checkLevelFolder(folder);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^levels\/day-001\.json: is not valid JSON/);
  });

  test.each([
    ['notes.txt'],
    ['day-1.json'],
    ['day-0001.json'],
    ['Day-001.json'],
    ['day-001.JSON'],
    ['day-001.json.bak'],
    ['README.md'],
  ])('rejects a stray file named %s', (name) => {
    // No Level beside it: on a case-insensitive file system "Day-001.json" would overwrite one.
    writeFile(name, '{}');
    expect(checkLevelFolder(folder)).toEqual([
      `levels/${name}: unexpected file; the folder may only hold Level files named day-NNN.json (and .gitkeep)`,
    ]);
  });

  test('rejects a subfolder', () => {
    writeLevels(1);
    mkdirSync(join(folder, 'drafts'));
    expect(checkLevelFolder(folder)).toEqual([
      'levels/drafts: unexpected entry; the folder may only hold Level files named day-NNN.json (and .gitkeep)',
    ]);
  });

  test('leaves the sudoku subfolder to its own check, but not a file named sudoku', () => {
    writeLevels(1);
    mkdirSync(join(folder, 'sudoku'));
    expect(checkLevelFolder(folder)).toEqual([]);
    rmSync(join(folder, 'sudoku'), { recursive: true });
    writeFile('sudoku', '');
    expect(checkLevelFolder(folder)).toHaveLength(1);
  });
});
