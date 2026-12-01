import { describe, expect, test } from 'vitest';
import type { AnswerBank, Rarity } from '../levels/types';
import { makeLevel } from '../levels/test-level';
import { editDistance, matchAnswer, typoBudget, type MatchResult } from './match';

type BankRow = string | [answer: string, rarity: Rarity, ...aliases: string[]];

/** A small Answer Bank: plain strings get Rarity 1. */
function bank(...rows: BankRow[]): AnswerBank {
  return rows.map((row) => {
    if (typeof row === 'string') return { answer: row, rarity: 1 };
    const [answer, rarity, ...aliases] = row;
    return aliases.length > 0 ? { answer, rarity, aliases } : { answer, rarity };
  });
}

/** The matched answer and how, or the status when there is no match. */
function summary(result: MatchResult): string {
  return result.status === 'match' ? `${result.entry.answer} (${result.via})` : result.status;
}

const dogs = makeLevel().prompts[0]!.answerBank;
const albums = makeLevel().prompts[4]!.answerBank;

describe('editDistance', () => {
  test.each([
    ['', '', 0],
    ['abc', '', 3],
    ['', 'abc', 3],
    ['poodle', 'poodle', 0],
    ['poodle', 'podle', 1],
    ['poodle', 'pooodle', 1],
    ['poodle', 'poodel', 1],
    ['beagle', 'baegle', 1],
    ['kitten', 'sitting', 3],
    ['ca', 'abc', 3],
  ])('%s to %s is %i', (a, b, expected) => {
    expect(editDistance(a, b)).toBe(expected);
    expect(editDistance(b, a)).toBe(expected);
  });

  test('stops early above the limit', () => {
    expect(editDistance('abcdefgh', 'zyxwvuts', 2)).toBe(3);
    expect(editDistance('a', 'abcd', 1)).toBe(2);
  });
});

describe('typoBudget', () => {
  test.each([
    [1, 0],
    [3, 0],
    [4, 1],
    [7, 1],
    [8, 2],
    [30, 2],
  ])('length %i gets %i edits', (length, budget) => {
    expect(typoBudget(length)).toBe(budget);
  });
});

describe('matchAnswer: empty input', () => {
  test.each(['', '   ', '\t\n', '?!', 'the', '-'])('%j is empty, not a miss', (input) => {
    // "the" alone normalizes to "the" (a lone article is kept), so it is a real miss.
    const expected = input === 'the' ? 'miss' : 'empty';
    expect(matchAnswer(input, dogs).status).toBe(expected);
  });
});

describe('matchAnswer: exact stage', () => {
  test.each([
    ['Poodle', 'Poodle'],
    ['poodle', 'Poodle'],
    ['  POODLE  ', 'Poodle'],
    ['german shepherd', 'German Shepherd'],
    ['alsatian', 'German Shepherd'],
    ['lab', 'Labrador Retriever'],
    ['Labrador', 'Labrador Retriever'],
    ['shibainu', 'Shiba Inu'],
    ['Shiba-Inu', 'Shiba Inu'],
    ['the beagle', 'Beagle'],
  ])('%j matches %s', (input, answer) => {
    const result = matchAnswer(input, dogs);
    expect(result).toMatchObject({ status: 'match', via: 'exact', distance: 0 });
    expect(summary(result)).toBe(`${answer} (exact)`);
  });

  test('reports which answer or alias matched and where the entry is', () => {
    expect(matchAnswer('alsatian', dogs)).toMatchObject({
      entryIndex: 2,
      matchedText: 'Alsatian',
      entry: { answer: 'German Shepherd', rarity: 1 },
    });
  });

  test('ignores spacing differences that normalizing leaves behind', () => {
    const rappers = bank('Jay-Z', 'Spider-Man', 'Lil Wayne');
    expect(summary(matchAnswer('Jay Z', rappers))).toBe('Jay-Z (exact)');
    expect(summary(matchAnswer('jayz', rappers))).toBe('Jay-Z (exact)');
    expect(summary(matchAnswer('spider man', rappers))).toBe('Spider-Man (exact)');
    expect(summary(matchAnswer('lilwayne', rappers))).toBe('Lil Wayne (exact)');
  });

  test.each([
    ['poodles', 'Poodle'],
    ['Beagles', 'Beagle'],
    ['labs', 'Labrador Retriever'],
  ])('accepts the plural %j for %s', (input, answer) => {
    expect(summary(matchAnswer(input, dogs))).toBe(`${answer} (exact)`);
  });

  test.each([
    ['Cheez-It', 'Cheez-Its'],
    ['puppy', 'Puppies'],
    ['puppies', 'Puppy'],
    ['box', 'Boxes'],
    ['boxes', 'Box'],
  ])('accepts %j for %s', (input, answer) => {
    expect(summary(matchAnswer(input, bank(answer)))).toBe(`${answer} (exact)`);
  });

  test('prefers a true exact match over a plural of a different answer', () => {
    const b = bank(['Pug', 1], ['Pugs', 4]);
    expect(summary(matchAnswer('pugs', b))).toBe('Pugs (exact)');
    expect(summary(matchAnswer('pug', b))).toBe('Pug (exact)');
  });

  test('does not pluralize numbers or very short words', () => {
    expect(matchAnswer('1989s', albums).status).toBe('miss');
    expect(matchAnswer('as', bank('A')).status).toBe('miss');
  });
});

describe('matchAnswer: typo stage', () => {
  test.each([
    ['poodel', 'Poodle', 1],
    ['beagel', 'Beagle', 1],
    ['dachsund', 'Dachshund', 1],
    ['whipet', 'Whippet', 1],
    ['basengi', 'Basenji', 1],
    ['german shepard', 'German Shepherd', 2],
    ['lagoto romagnollo', 'Lagotto Romagnolo', 2],
    ['otterhoud', 'Otterhound', 1],
  ])('%j matches %s with %i edits', (input, answer, distance) => {
    const result = matchAnswer(input, dogs);
    expect(summary(result)).toBe(`${answer} (typo)`);
    expect(result).toMatchObject({ distance });
  });

  test('accepts a typo in a plural', () => {
    expect(summary(matchAnswer('beagels', dogs))).toBe('Beagle (typo)');
  });

  test('counts a swap of neighboring letters as one edit', () => {
    // "Reputaiton" has one swap: allowed for a 10-letter word either way, but
    // "Lvoer" needs the swap to count as one edit to fit a 5-letter budget.
    expect(summary(matchAnswer('Lvoer', albums))).toBe('Lover (typo)');
  });

  test('allows one edit for 4 to 7 letters, not two', () => {
    expect(matchAnswer('podl', dogs).status).toBe('miss'); // poodle: 2 deletions
    expect(summary(matchAnswer('beigle', dogs))).toBe('Beagle (typo)');
    expect(matchAnswer('beiglr', dogs).status).toBe('miss');
  });

  test('allows two edits for 8 or more letters, not three', () => {
    expect(summary(matchAnswer('dashhund', dogs))).toBe('Dachshund (typo)');
    expect(matchAnswer('dshhnd', dogs).status).toBe('miss');
    expect(matchAnswer('otterhxxxd', dogs).status).toBe('miss');
  });

  test('measures the budget on the shorter string, so short aliases get none', () => {
    // "Lab" is 3 letters: "Labb" or "Lap" must not reach it even though "Labb" is 4.
    expect(matchAnswer('labb', dogs).status).toBe('miss');
    expect(matchAnswer('lap', dogs).status).toBe('miss');
  });

  test('picks the closest candidate', () => {
    const b = bank(['Salmon', 4], ['Salmonella', 1]);
    expect(summary(matchAnswer('salmonela', b))).toBe('Salmonella (typo)');
  });
});

describe('matchAnswer: traps', () => {
  test('short words get no typo budget: "cat" never becomes "bat"', () => {
    const b = bank('Bat', 'Rat', 'Dog');
    expect(matchAnswer('cat', b).status).toBe('miss');
    expect(matchAnswer('ratt', b).status).toBe('miss');
  });

  test('a valid answer always matches itself, never a neighbor', () => {
    const b = bank(['Loon', 1], ['Lion', 4], ['Parks', 1], ['Paris', 3]);
    expect(summary(matchAnswer('lion', b))).toBe('Lion (exact)');
    expect(summary(matchAnswer('loon', b))).toBe('Loon (exact)');
    expect(summary(matchAnswer('paris', b))).toBe('Paris (exact)');
    expect(summary(matchAnswer('parks', b))).toBe('Parks (exact)');
  });

  test('an ambiguous typo gets the lower Rarity of the two answers', () => {
    // "lian" is one edit from both "Lion" and "Loan".
    expect(summary(matchAnswer('lian', bank(['Lion', 4], ['Loan', 2])))).toBe('Loan (typo)');
    expect(summary(matchAnswer('lian', bank(['Loan', 4], ['Lion', 2])))).toBe('Lion (typo)');
  });

  test('ties at the same Rarity go to the earlier answer', () => {
    expect(summary(matchAnswer('lian', bank(['Lion', 2], ['Loan', 2])))).toBe('Lion (typo)');
  });

  test('a closer candidate beats a lower Rarity', () => {
    const b = bank(['Marmoset', 1], ['Marmot', 4]);
    expect(summary(matchAnswer('marmott', b))).toBe('Marmot (typo)');
  });

  test('never typo-matches numbers', () => {
    expect(matchAnswer('1988', albums).status).toBe('miss');
    expect(matchAnswer('19899', albums).status).toBe('miss');
    expect(summary(matchAnswer('1989', albums))).toBe('1989 (exact)');
  });

  test('does not typo-match a word onto a number-only answer', () => {
    expect(matchAnswer('198a', albums).status).toBe('miss');
  });

  test('known false accept: a different real word one edit away is accepted when it is not in the bank', () => {
    // There is no dictionary: "lion" typed for a bird Prompt whose bank has
    // "Loon" but not "Lion" is taken as a typo of "Loon". Documented, not fixed.
    expect(summary(matchAnswer('lion', bank('Loon')))).toBe('Loon (typo)');
    expect(summary(matchAnswer('paris', bank('Parks')))).toBe('Parks (typo)');
  });

  test('a plural of a short wrong word does not reach a short answer', () => {
    expect(matchAnswer('bats', bank('Cat')).status).toBe('miss');
    expect(matchAnswer('rats', bank('Cats')).status).toBe('miss');
  });

  test('known false reject: a misspelling that moves letters far is too many edits', () => {
    // "daschund" is 3 edits from "dachshund" under this distance (no
    // non-neighbor swaps), over the 2-edit budget.
    expect(matchAnswer('daschund', dogs).status).toBe('miss');
  });

  test('does not accept an unrelated answer of similar length', () => {
    expect(matchAnswer('Husky', dogs).status).toBe('miss');
    expect(matchAnswer('Collie', dogs).status).toBe('miss');
    expect(matchAnswer('Rottweiler', dogs).status).toBe('miss');
  });
});
