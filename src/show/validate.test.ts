import { expect, test } from 'vitest';
import { makeShowLevel } from './test-level';
import { validateShowLevel } from './validate';

/** A fresh valid Level as plain JSON data, to break in each test. */
function sample(): any {
  return JSON.parse(JSON.stringify(makeShowLevel(4)));
}

function problemsWith(edit: (level: any) => void): string[] {
  const level = sample();
  edit(level);
  return validateShowLevel(level);
}

test('the sample Level is valid', () => {
  expect(validateShowLevel(sample())).toEqual([]);
});

test('answer may be an index or the correct string', () => {
  expect(problemsWith((l) => (l.categories[0].clues[0].answer = 2))).toEqual([]);
  expect(problemsWith((l) => (l.categories[0].clues[0].answer = 4))[0]).toMatch(/answer index/);
  expect(problemsWith((l) => (l.categories[0].clues[0].answer = 'Nope'))[0]).toMatch(/not one of the choices/);
  expect(problemsWith((l) => (l.final.answer = true))[0]).toMatch(/answer must be/);
});

test('rejects non-objects and missing or unknown keys', () => {
  expect(validateShowLevel(null)[0]).toMatch(/JSON object/);
  expect(problemsWith((l) => delete l.final)).toEqual(['Level: missing key "final"']);
  expect(problemsWith((l) => (l.extra = 1))[0]).toMatch(/unknown key "extra"/);
  expect(problemsWith((l) => (l.categories[1].clues[0].hint = 'x'))[0]).toMatch(/Category 2, clue 1: unknown key "hint"/);
  expect(problemsWith((l) => (l.final.value = 500))[0]).toMatch(/Final: unknown key "value"/);
});

test('needs a positive whole day', () => {
  expect(problemsWith((l) => (l.day = 0))[0]).toMatch(/day must be/);
  expect(problemsWith((l) => (l.day = '1'))[0]).toMatch(/day must be/);
});

test('needs exactly three different known Categories', () => {
  expect(problemsWith((l) => l.categories.pop())[0]).toMatch(/needs exactly 3$/);
  expect(problemsWith((l) => (l.categories[2].category = 'blueberry'))[0]).toMatch(/already used/);
  expect(problemsWith((l) => (l.categories[0].category = 'sports'))[0]).toMatch(/category must be one of/);
  expect(problemsWith((l) => (l.final.category = 'sports'))[0]).toMatch(/Final: category must be/);
});

test('needs three clues valued 100, 200, 300 in order', () => {
  expect(problemsWith((l) => l.categories[0].clues.pop())[0]).toMatch(/3 clues, it needs exactly 3|needs exactly 3/);
  expect(problemsWith((l) => (l.categories[0].clues[1].value = 300))[0]).toMatch(/value must be 200/);
});

test('needs four distinct, non-empty, short choices', () => {
  expect(problemsWith((l) => l.final.choices.pop())[0]).toMatch(/needs exactly 4/);
  expect(problemsWith((l) => (l.final.choices[3] = 'right f'))[0]).toMatch(/same as choice 2/);
  expect(problemsWith((l) => (l.final.choices[3] = ' '))[0]).toMatch(/must not be empty/);
  expect(problemsWith((l) => (l.final.choices[3] = 'x'.repeat(41)))[0]).toMatch(/limit is 40/);
  expect(problemsWith((l) => (l.final.choices[3] = ' x'))[0]).toMatch(/whitespace/);
});

test('length limits on text, title and note', () => {
  expect(problemsWith((l) => (l.categories[0].clues[0].text = 'x'.repeat(141)))[0]).toMatch(/limit is 140/);
  expect(problemsWith((l) => (l.categories[0].title = 'x'.repeat(25)))[0]).toMatch(/title .* limit is 24/);
  expect(problemsWith((l) => (l.final.note = 'x'.repeat(121)))[0]).toMatch(/note .* limit is 120/);
  expect(problemsWith((l) => delete l.final.note)).toEqual([]);
});

test('no clue text repeats within a Level', () => {
  expect(problemsWith((l) => (l.final.text = l.categories[0].clues[0].text.toUpperCase()))[0]).toMatch(/Final: same text as Category 1, clue 1/);
});
