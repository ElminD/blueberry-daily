import { describe, expect, test } from 'vitest';
import { makeAnswerBank, makeLevel } from './test-level';
import {
  MAX_ANSWER_BANK_SIZE,
  MAX_ANSWER_LENGTH,
  MAX_PROMPT_TEXT_LENGTH,
  MIN_ANSWER_BANK_SIZE,
  validateLevel,
} from './validate';

// Tests change sample Levels into shapes the types forbid, the way a bad generated file would.
type Loose = any;

function looseLevel(): Loose {
  return makeLevel();
}

/** Asserts the Level has exactly one problem and that it contains every fragment. */
function expectOneProblem(level: unknown, ...fragments: string[]): void {
  const problems = validateLevel(level);
  expect(problems).toHaveLength(1);
  for (const fragment of fragments) {
    expect(problems[0]).toContain(fragment);
  }
}

describe('validateLevel', () => {
  test('accepts a valid Level', () => {
    expect(validateLevel(makeLevel())).toEqual([]);
  });

  test('accepts a valid Level after a JSON round trip', () => {
    expect(validateLevel(JSON.parse(JSON.stringify(makeLevel(42))))).toEqual([]);
  });

  describe('Level shape', () => {
    test.each([
      ['null', null],
      ['an array', []],
      ['a string', 'level'],
      ['a number', 7],
    ])('rejects %s', (_name, input) => {
      expectOneProblem(input, 'Level: must be a JSON object');
    });

    test('rejects an unknown key on the Level', () => {
      const level = looseLevel();
      level.date = '2026-12-06';
      expectOneProblem(level, 'Level: unknown key "date"');
    });

    test('rejects a missing day', () => {
      const level = looseLevel();
      delete level.day;
      expectOneProblem(level, 'Level: missing key "day"');
    });

    test('rejects missing prompts', () => {
      const level = looseLevel();
      delete level.prompts;
      expect(validateLevel(level)).toEqual(['Level: missing key "prompts"']);
    });

    test('rejects prompts that are not an array', () => {
      const level = looseLevel();
      level.prompts = {};
      expectOneProblem(level, 'Level: prompts must be an array');
    });
  });

  describe('day', () => {
    test.each([
      ['zero', 0],
      ['a negative number', -1],
      ['a fraction', 1.5],
      ['a numeric string', '1'],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['null', null],
    ])('rejects %s', (_name, day) => {
      const level = looseLevel();
      level.day = day;
      expectOneProblem(level, 'Level: day must be a positive integer');
    });

    test('accepts a large day', () => {
      expect(validateLevel(makeLevel(365))).toEqual([]);
    });
  });

  describe('Prompts', () => {
    test('rejects fewer than 7 Prompts', () => {
      const level = looseLevel();
      level.prompts.pop();
      expectOneProblem(level, 'Level: has 6 Prompts, it needs exactly 7');
    });

    test('rejects more than 7 Prompts', () => {
      const level = looseLevel();
      level.prompts.push({ ...level.prompts[0], text: 'A cat breed' });
      expectOneProblem(level, 'Level: has 8 Prompts, it needs exactly 7');
    });

    test('rejects a Prompt that is not an object', () => {
      const level = looseLevel();
      level.prompts[2] = 'A Real Housewives city';
      expectOneProblem(level, 'Prompt 3: must be an object');
    });

    test('rejects an unknown key on a Prompt', () => {
      const level = looseLevel();
      level.prompts[0].hint = 'Woof';
      expectOneProblem(level, 'Prompt 1 "A dog breed": unknown key "hint"');
    });

    test.each(['category', 'text', 'answerBank'])('rejects a Prompt missing %s', (key) => {
      const level = looseLevel();
      delete level.prompts[1][key];
      const problems = validateLevel(level);
      expect(problems).toContainEqual(expect.stringContaining(`missing key "${key}"`));
      expect(problems.every((problem) => problem.startsWith('Prompt 2') || problem.startsWith('Level: uses'))).toBe(true);
    });

    test('rejects fewer than 4 different Categories', () => {
      const level = looseLevel();
      for (const prompt of level.prompts.slice(3)) prompt.category = 'animals';
      expectOneProblem(level, 'Level: uses 3 different Categories', 'at least 4');
    });

    test('accepts exactly 4 different Categories', () => {
      const level = looseLevel();
      for (const prompt of level.prompts.slice(4)) prompt.category = 'animals';
      expect(validateLevel(level)).toEqual([]);
    });

    test.each([
      ['an unknown id', 'sports'],
      ['a different case', 'Fashion'],
      ['a display name', 'Pop culture'],
      ['a number', 1],
    ])('rejects a Category that is %s', (_name, category) => {
      const level = looseLevel();
      level.prompts[1].category = category;
      expectOneProblem(level, 'Prompt 2 "A luxury fashion house": category must be one of');
    });

    test('rejects two Prompts whose text normalizes to the same value', () => {
      const level = looseLevel();
      level.prompts[6].text = 'a Dog Breed!';
      expectOneProblem(level, 'Prompt 7 "a Dog Breed!": same text as Prompt 1');
    });
  });

  describe('Prompt text', () => {
    test('rejects empty text', () => {
      const level = looseLevel();
      level.prompts[0].text = '';
      expectOneProblem(level, 'Prompt 1 "": text must not be empty');
    });

    test('rejects whitespace-only text', () => {
      const level = looseLevel();
      level.prompts[0].text = '   ';
      expectOneProblem(level, 'text must not be empty');
    });

    test('rejects untrimmed text', () => {
      const level = looseLevel();
      level.prompts[0].text = 'A dog breed ';
      expectOneProblem(level, 'Prompt 1 "A dog breed ": text has leading or trailing whitespace');
    });

    test('rejects text that is not a string', () => {
      const level = looseLevel();
      level.prompts[0].text = 42;
      expectOneProblem(level, 'Prompt 1: text must be a string');
    });

    test(`rejects text longer than ${MAX_PROMPT_TEXT_LENGTH} characters`, () => {
      const level = looseLevel();
      level.prompts[0].text = 'A'.repeat(MAX_PROMPT_TEXT_LENGTH + 1);
      expectOneProblem(level, `text is ${MAX_PROMPT_TEXT_LENGTH + 1} characters long, the limit is ${MAX_PROMPT_TEXT_LENGTH}`);
    });

    test(`accepts text of exactly ${MAX_PROMPT_TEXT_LENGTH} characters`, () => {
      const level = looseLevel();
      level.prompts[0].text = 'A'.repeat(MAX_PROMPT_TEXT_LENGTH);
      expect(validateLevel(level)).toEqual([]);
    });
  });

  describe('Answer Bank size', () => {
    test('rejects an Answer Bank that is not an array', () => {
      const level = looseLevel();
      level.prompts[0].answerBank = { answer: 'Poodle', rarity: 1 };
      expectOneProblem(level, 'Prompt 1 "A dog breed": answerBank must be an array');
    });

    test(`rejects fewer than ${MIN_ANSWER_BANK_SIZE} entries`, () => {
      const level = looseLevel();
      level.prompts[0].answerBank.pop();
      expectOneProblem(level, 'Prompt 1 "A dog breed": Answer Bank has 11 entries, it needs between 12 and 200');
    });

    test(`rejects more than ${MAX_ANSWER_BANK_SIZE} entries`, () => {
      const level = looseLevel();
      level.prompts[0].answerBank = makeAnswerBank(MAX_ANSWER_BANK_SIZE + 1);
      expectOneProblem(level, `Answer Bank has ${MAX_ANSWER_BANK_SIZE + 1} entries`);
    });

    test.each([MIN_ANSWER_BANK_SIZE, MAX_ANSWER_BANK_SIZE])('accepts exactly %i entries', (size) => {
      const level = looseLevel();
      level.prompts[0].answerBank = makeAnswerBank(size);
      expect(validateLevel(level)).toEqual([]);
    });
  });

  describe('Answer Bank entries', () => {
    test('rejects an entry that is not an object', () => {
      const level = looseLevel();
      level.prompts[0].answerBank.push('Pug');
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 13: must be an object');
    });

    test('rejects an unknown key on an entry', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].alias = ['Toy Poodle'];
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 4 "Poodle": unknown key "alias"');
    });

    test('rejects an entry with no answer', () => {
      const level = looseLevel();
      delete level.prompts[0].answerBank[3].answer;
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 4: missing key "answer"');
    });

    test('rejects an entry with no rarity', () => {
      const level = looseLevel();
      delete level.prompts[0].answerBank[4].rarity;
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 5 "Beagle": missing key "rarity"');
    });

    test('accepts an entry with an empty alias list', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].aliases = [];
      expect(validateLevel(level)).toEqual([]);
    });
  });

  describe('answer and alias strings', () => {
    const badStrings: [string, unknown, string][] = [
      ['empty', '', 'must not be empty'],
      ['whitespace only', '  ', 'must not be empty'],
      ['untrimmed', ' Pug', 'has leading or trailing whitespace'],
      ['not a string', 7, 'must be a string'],
      ['too long', 'P'.repeat(MAX_ANSWER_LENGTH + 1), `is ${MAX_ANSWER_LENGTH + 1} characters long, the limit is ${MAX_ANSWER_LENGTH}`],
      ['only punctuation', '?!', 'normalizes to an empty string'],
    ];

    test.each(badStrings)('rejects an answer that is %s', (_name, answer, message) => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].answer = answer;
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 4', message);
    });

    test.each(badStrings)('rejects an alias that is %s', (_name, alias, message) => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].aliases = [alias];
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 4 "Poodle", alias 1', message);
    });

    test(`accepts an answer of exactly ${MAX_ANSWER_LENGTH} characters`, () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].answer = 'P'.repeat(MAX_ANSWER_LENGTH);
      expect(validateLevel(level)).toEqual([]);
    });

    test('rejects aliases that are not an array', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].aliases = 'Toy Poodle';
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 4 "Poodle": aliases must be an array');
    });
  });

  describe('duplicate answers within a Prompt', () => {
    test('rejects two answers that normalize to the same value, saying where', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[8].answer = 'poodle';
      expect(validateLevel(level)).toEqual([
        'Prompt 1 "A dog breed": duplicate answer "poodle" (answer 9 "poodle" repeats answer 4 "Poodle")',
      ]);
    });

    test('rejects answers that differ only in accents, case, punctuation or a leading article', () => {
      const level = looseLevel();
      level.prompts[1].answerBank[8].answer = 'The HERMES';
      expectOneProblem(level, 'duplicate answer "hermes"');
    });

    test('rejects an alias that repeats another answer', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[1].aliases = ['Labrador'];
      expectOneProblem(level, 'duplicate answer "labrador"', 'alias "Labrador" of answer 2');
    });

    test('rejects an alias that repeats its own answer', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].aliases = ['Poodle'];
      expectOneProblem(level, 'duplicate answer "poodle"');
    });

    test('rejects two aliases on one entry that normalize to the same value', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[3].aliases = ['Toy Poodle', 'toy  poodle!'];
      expectOneProblem(level, 'duplicate answer "toy poodle"');
    });

    test('accepts the same answer in two different Prompts', () => {
      const level = looseLevel();
      level.prompts[6].answerBank[11].answer = 'Poodle';
      expect(validateLevel(level)).toEqual([]);
    });
  });

  describe('Rarity', () => {
    test.each([
      ['a string', '1'],
      ['zero', 0],
      ['five', 5],
      ['a fraction', 2.5],
      ['null', null],
    ])('rejects a Rarity that is %s', (_name, rarity) => {
      const level = looseLevel();
      level.prompts[0].answerBank[4].rarity = rarity;
      expectOneProblem(level, 'Prompt 1 "A dog breed", answer 5 "Beagle": rarity must be the number 1, 2, 3 or 4');
    });

    test('rejects an Answer Bank missing a Rarity tier', () => {
      const level = looseLevel();
      for (const entry of level.prompts[0].answerBank) {
        if (entry.rarity === 3) entry.rarity = 2;
      }
      expectOneProblem(level, 'Prompt 1 "A dog breed": Answer Bank has no answers of Rarity 3');
    });

    test('lists every missing Rarity tier', () => {
      const level = looseLevel();
      for (const entry of level.prompts[0].answerBank) {
        if (entry.rarity !== 1) entry.rarity = 2;
      }
      expectOneProblem(level, 'no answers of Rarity 3, 4');
    });

    test('rejects fewer than 3 answers of Rarity 1', () => {
      const level = looseLevel();
      const bank = level.prompts[0].answerBank;
      bank[0].rarity = 2;
      bank[1].rarity = 2;
      expectOneProblem(level, 'Prompt 1 "A dog breed": Answer Bank has 2 answers of Rarity 1, it needs at least 3');
    });

    test('accepts exactly 3 answers of Rarity 1', () => {
      const level = looseLevel();
      level.prompts[0].answerBank[0].rarity = 2;
      expect(validateLevel(level)).toEqual([]);
    });

    test('rejects Rarity 4 on more than 40% of the Answer Bank', () => {
      const level = looseLevel();
      const bank = level.prompts[0].answerBank;
      // 12 entries: 3 of tier 1, 1 of tier 2, 3 of tier 3, 5 of tier 4 (41.7%).
      bank[3].rarity = 4;
      bank[4].rarity = 4;
      bank[5].rarity = 4;
      expectOneProblem(level, 'Prompt 1 "A dog breed": Answer Bank has 5 of 12 answers at Rarity 4, the limit is 4 (40%)');
    });

    test('accepts Rarity 4 on exactly 40% of the Answer Bank', () => {
      const level = looseLevel();
      // 15 entries with 6 of tier 4 is exactly 40%.
      const bank = makeAnswerBank(15);
      for (const entry of bank) if (entry.rarity === 3) entry.rarity = 4;
      bank[2]!.rarity = 3;
      expect(bank.filter((entry) => entry.rarity === 4)).toHaveLength(6);
      level.prompts[0].answerBank = bank;
      expect(validateLevel(level)).toEqual([]);
    });
  });

  test('reports several problems at once', () => {
    const level = looseLevel();
    level.day = 0;
    level.prompts[0].answerBank[0].rarity = '1';
    level.prompts[3].text = '';
    expect(validateLevel(level)).toHaveLength(3);
  });
});
