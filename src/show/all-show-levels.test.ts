// @vitest-environment node
// The gate for Blueberry Show Levels: every file in show-levels/ must pass.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { CATEGORIES } from '../levels/types';
import { checkShowFolder } from './check-show-folder';
import { loadShowLevels } from './levels';
import { correctPositions } from './order';
import { normalizeText } from './validate';

const FOLDER = fileURLToPath(new URL('../../show-levels', import.meta.url));
const TRIVIA_FOLDER = fileURLToPath(new URL('../../levels', import.meta.url));

test('every Level file in show-levels/ is valid and the days run from 1 with no gaps', () => {
  const { problems, levels } = checkShowFolder(FOLDER);
  expect(problems).toEqual([]);
  expect(levels.length).toBeGreaterThanOrEqual(14);
});

test('the bundled loader sees every file', () => {
  const { levels } = checkShowFolder(FOLDER);
  const loaded = loadShowLevels();
  expect([...loaded.keys()].sort((a, b) => a - b)).toEqual(levels.map((l) => l.day).sort((a, b) => a - b));
});

test('every Category appears on the board in the first 14 days', () => {
  const { levels } = checkShowFolder(FOLDER);
  const counts = new Map<string, number>();
  for (const level of levels.filter((l) => l.day <= 14)) {
    for (const column of level.categories) counts.set(column.category, (counts.get(column.category) ?? 0) + 1);
  }
  for (const category of CATEGORIES) expect(counts.get(category) ?? 0, category).toBeGreaterThanOrEqual(4);
});

test('no clue repeats a Rare Answers Prompt word for word', () => {
  const prompts = new Set<string>();
  for (const name of readdirSync(TRIVIA_FOLDER).filter((n) => n.endsWith('.json'))) {
    const level = JSON.parse(readFileSync(join(TRIVIA_FOLDER, name), 'utf8')) as { prompts: { text: string }[] };
    for (const prompt of level.prompts) prompts.add(normalizeText(prompt.text));
  }
  const { levels } = checkShowFolder(FOLDER);
  for (const level of levels) {
    for (const column of level.categories) for (const clue of column.clues) expect(prompts.has(normalizeText(clue.text))).toBe(false);
    expect(prompts.has(normalizeText(level.final.text))).toBe(false);
  }
});

test('the correct choice is spread over all four positions', () => {
  const { levels } = checkShowFolder(FOLDER);
  for (const level of levels) {
    expect(new Set(correctPositions(level.day)).size).toBe(4);
  }
});
