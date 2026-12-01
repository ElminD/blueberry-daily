import { normalizeAnswer } from '../game/normalize';
import { CATEGORIES, RARITIES, type Rarity } from './types';

export const PROMPTS_PER_LEVEL = 7;
export const MIN_CATEGORIES_PER_LEVEL = 4;
export const MAX_PROMPT_TEXT_LENGTH = 80;
export const MIN_ANSWER_BANK_SIZE = 12;
export const MAX_ANSWER_BANK_SIZE = 200;
export const MAX_ANSWER_LENGTH = 40;
export const MIN_RARITY_1_ANSWERS = 3;
/** The largest share of an Answer Bank that may be Rarity 4. */
export const MAX_RARITY_4_SHARE = 0.4;

const LEVEL_KEYS = ['day', 'prompts'];
const PROMPT_KEYS = ['category', 'text', 'answerBank'];
const ANSWER_BANK_ENTRY_KEYS = ['answer', 'aliases', 'rarity'];

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function quote(value: unknown): string {
  return JSON.stringify(value) ?? String(value);
}

function describeValue(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'string') return `the string ${quote(value)}`;
  if (typeof value === 'object') return 'an object';
  return `${typeof value} ${String(value)}`;
}

function checkKeys(
  object: JsonObject,
  allowed: readonly string[],
  required: readonly string[],
  where: string,
  problems: string[],
): void {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      problems.push(`${where}: unknown key ${quote(key)} (allowed keys: ${allowed.join(', ')})`);
    }
  }
  for (const key of required) {
    if (!(key in object)) {
      problems.push(`${where}: missing key ${quote(key)}`);
    }
  }
}

/** Checks one answer or alias string and returns its normalized form when usable. */
function checkAnswerString(value: unknown, where: string, problems: string[]): string | undefined {
  if (typeof value !== 'string') {
    problems.push(`${where}: must be a string, got ${describeValue(value)}`);
    return undefined;
  }
  if (value.trim() === '') {
    problems.push(`${where}: must not be empty`);
    return undefined;
  }
  if (value !== value.trim()) {
    problems.push(`${where}: has leading or trailing whitespace`);
  }
  if (value.length > MAX_ANSWER_LENGTH) {
    problems.push(
      `${where}: is ${value.length} characters long, the limit is ${MAX_ANSWER_LENGTH}`,
    );
  }
  const normalized = normalizeAnswer(value);
  if (normalized === '') {
    problems.push(`${where}: normalizes to an empty string, so it can never be matched`);
    return undefined;
  }
  return normalized;
}

function checkPromptText(text: unknown, where: string, problems: string[]): void {
  if (typeof text !== 'string') {
    problems.push(`${where}: text must be a string, got ${describeValue(text)}`);
    return;
  }
  if (text.trim() === '') {
    problems.push(`${where}: text must not be empty`);
    return;
  }
  if (text !== text.trim()) {
    problems.push(`${where}: text has leading or trailing whitespace`);
  }
  if (text.length > MAX_PROMPT_TEXT_LENGTH) {
    problems.push(
      `${where}: text is ${text.length} characters long, the limit is ${MAX_PROMPT_TEXT_LENGTH}`,
    );
  }
}

function checkAnswerBank(answerBank: unknown, where: string, problems: string[]): void {
  if (!Array.isArray(answerBank)) {
    problems.push(`${where}: answerBank must be an array, got ${describeValue(answerBank)}`);
    return;
  }
  if (answerBank.length < MIN_ANSWER_BANK_SIZE || answerBank.length > MAX_ANSWER_BANK_SIZE) {
    problems.push(
      `${where}: Answer Bank has ${answerBank.length} entries, it needs between ${MIN_ANSWER_BANK_SIZE} and ${MAX_ANSWER_BANK_SIZE}`,
    );
  }

  // Every answer and alias in this Prompt, by normalized form, to spot duplicates.
  const seen = new Map<string, string>();
  const rarityCounts = new Map<Rarity, number>(RARITIES.map((rarity) => [rarity, 0]));

  const recordString = (normalized: string | undefined, label: string): void => {
    if (normalized === undefined) return;
    const first = seen.get(normalized);
    if (first === undefined) {
      seen.set(normalized, label);
    } else {
      problems.push(
        `${where}: duplicate answer ${quote(normalized)} (${label} repeats ${first})`,
      );
    }
  };

  answerBank.forEach((entry: unknown, entryIndex) => {
    const entryWhere = `${where}, answer ${entryIndex + 1}`;
    if (!isObject(entry)) {
      problems.push(`${entryWhere}: must be an object, got ${describeValue(entry)}`);
      return;
    }
    const entryLabel =
      typeof entry.answer === 'string'
        ? `${entryWhere} ${quote(entry.answer)}`
        : entryWhere;
    checkKeys(entry, ANSWER_BANK_ENTRY_KEYS, ['answer', 'rarity'], entryLabel, problems);

    if ('answer' in entry) {
      recordString(
        checkAnswerString(entry.answer, entryLabel, problems),
        `answer ${entryIndex + 1} ${quote(entry.answer)}`,
      );
    }

    if ('aliases' in entry) {
      if (!Array.isArray(entry.aliases)) {
        problems.push(`${entryLabel}: aliases must be an array, got ${describeValue(entry.aliases)}`);
      } else {
        entry.aliases.forEach((alias: unknown, aliasIndex) => {
          const aliasWhere = `${entryLabel}, alias ${aliasIndex + 1}${typeof alias === 'string' ? ` ${quote(alias)}` : ''}`;
          recordString(
            checkAnswerString(alias, aliasWhere, problems),
            `alias ${quote(alias)} of answer ${entryIndex + 1}`,
          );
        });
      }
    }

    if ('rarity' in entry) {
      const rarity = entry.rarity;
      if (typeof rarity === 'number' && (RARITIES as readonly number[]).includes(rarity)) {
        const tier = rarity as Rarity;
        rarityCounts.set(tier, (rarityCounts.get(tier) ?? 0) + 1);
      } else {
        problems.push(
          `${entryLabel}: rarity must be the number 1, 2, 3 or 4, got ${describeValue(rarity)}`,
        );
      }
    }
  });

  const missingTiers = RARITIES.filter((rarity) => rarityCounts.get(rarity) === 0);
  if (missingTiers.length > 0) {
    problems.push(
      `${where}: Answer Bank has no answers of Rarity ${missingTiers.join(', ')}; all four Rarity tiers must be present`,
    );
  }
  const rarity1 = rarityCounts.get(1) ?? 0;
  if (rarity1 < MIN_RARITY_1_ANSWERS) {
    problems.push(
      `${where}: Answer Bank has ${rarity1} answers of Rarity 1, it needs at least ${MIN_RARITY_1_ANSWERS}`,
    );
  }
  const rarity4 = rarityCounts.get(4) ?? 0;
  // Integer division gives the exact same double as the share at the boundary (2 / 5 === 0.4).
  if (answerBank.length > 0 && rarity4 / answerBank.length > MAX_RARITY_4_SHARE) {
    const maxRarity4 = Math.floor(answerBank.length * MAX_RARITY_4_SHARE + 1e-9);
    problems.push(
      `${where}: Answer Bank has ${rarity4} of ${answerBank.length} answers at Rarity 4, the limit is ${maxRarity4} (${MAX_RARITY_4_SHARE * 100}%)`,
    );
  }
}

/**
 * Checks a parsed Level file against every rule that can be checked mechanically.
 * Returns human-readable problems, each saying where it is; an empty array means valid.
 */
export function validateLevel(input: unknown): string[] {
  const problems: string[] = [];

  if (!isObject(input)) {
    return [`Level: must be a JSON object, got ${describeValue(input)}`];
  }
  checkKeys(input, LEVEL_KEYS, LEVEL_KEYS, 'Level', problems);

  if ('day' in input) {
    const day = input.day;
    if (typeof day !== 'number' || !Number.isSafeInteger(day) || day < 1) {
      problems.push(`Level: day must be a positive integer, got ${describeValue(day)}`);
    }
  }

  if (!('prompts' in input)) return problems;
  const prompts = input.prompts;
  if (!Array.isArray(prompts)) {
    problems.push(`Level: prompts must be an array, got ${describeValue(prompts)}`);
    return problems;
  }
  if (prompts.length !== PROMPTS_PER_LEVEL) {
    problems.push(
      `Level: has ${prompts.length} Prompts, it needs exactly ${PROMPTS_PER_LEVEL}`,
    );
  }

  const categories = new Set<string>();
  const promptTexts = new Map<string, number>();

  prompts.forEach((prompt: unknown, promptIndex) => {
    const number = promptIndex + 1;
    if (!isObject(prompt)) {
      problems.push(`Prompt ${number}: must be an object, got ${describeValue(prompt)}`);
      return;
    }
    const where =
      typeof prompt.text === 'string' ? `Prompt ${number} ${quote(prompt.text)}` : `Prompt ${number}`;
    checkKeys(prompt, PROMPT_KEYS, PROMPT_KEYS, where, problems);

    if ('category' in prompt) {
      const category = prompt.category;
      if (typeof category === 'string' && (CATEGORIES as readonly string[]).includes(category)) {
        categories.add(category);
      } else {
        problems.push(
          `${where}: category must be one of ${CATEGORIES.join(', ')}, got ${describeValue(category)}`,
        );
      }
    }

    if ('text' in prompt) {
      checkPromptText(prompt.text, where, problems);
      if (typeof prompt.text === 'string') {
        const normalized = normalizeAnswer(prompt.text);
        const first = promptTexts.get(normalized);
        if (first === undefined) {
          promptTexts.set(normalized, number);
        } else if (normalized !== '') {
          problems.push(`${where}: same text as Prompt ${first}`);
        }
      }
    }

    if ('answerBank' in prompt) {
      checkAnswerBank(prompt.answerBank, where, problems);
    }
  });

  if (categories.size < MIN_CATEGORIES_PER_LEVEL) {
    problems.push(
      `Level: uses ${categories.size} different Categories (${[...categories].join(', ') || 'none'}), it needs at least ${MIN_CATEGORIES_PER_LEVEL}`,
    );
  }

  return problems;
}
