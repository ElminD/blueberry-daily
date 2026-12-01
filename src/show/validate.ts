// Checks a parsed Blueberry Show Level file against every rule that can be checked
// mechanically. Like validateLevel for Rare Answers, it returns human-readable
// problems, each saying where it is; an empty array means valid.
import { CATEGORIES } from '../levels/types';
import { CHOICES_PER_CLUE, CLUE_VALUES, COLUMNS_PER_LEVEL } from './types';

export const MAX_TITLE_LENGTH = 24;
export const MAX_CLUE_TEXT_LENGTH = 140;
export const MAX_CHOICE_LENGTH = 40;
export const MAX_NOTE_LENGTH = 120;

const LEVEL_KEYS = ['day', 'categories', 'final'];
const COLUMN_KEYS = ['category', 'title', 'clues'];
const CLUE_KEYS = ['value', 'text', 'choices', 'answer', 'note'];
const CLUE_REQUIRED = ['value', 'text', 'choices', 'answer'];
const FINAL_KEYS = ['category', 'title', 'text', 'choices', 'answer', 'note'];
const FINAL_REQUIRED = ['category', 'title', 'text', 'choices', 'answer'];

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function quote(value: unknown): string {
  return JSON.stringify(value) ?? String(value);
}

function describe(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'string') return `the string ${quote(value)}`;
  if (typeof value === 'object') return 'an object';
  return `${typeof value} ${String(value)}`;
}

/** Lowercase, no punctuation or extra spaces: for spotting repeats. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function checkKeys(object: JsonObject, allowed: readonly string[], required: readonly string[], where: string, problems: string[]) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) problems.push(`${where}: unknown key ${quote(key)} (allowed keys: ${allowed.join(', ')})`);
  }
  for (const key of required) {
    if (!(key in object)) problems.push(`${where}: missing key ${quote(key)}`);
  }
}

function checkString(value: unknown, label: string, max: number, where: string, problems: string[]): value is string {
  if (typeof value !== 'string') {
    problems.push(`${where}: ${label} must be a string, got ${describe(value)}`);
    return false;
  }
  if (value.trim() === '') {
    problems.push(`${where}: ${label} must not be empty`);
    return false;
  }
  if (value !== value.trim()) problems.push(`${where}: ${label} has leading or trailing whitespace`);
  if (value.length > max) problems.push(`${where}: ${label} is ${value.length} characters long, the limit is ${max}`);
  return true;
}

function checkCategory(value: unknown, where: string, problems: string[]): string | undefined {
  if (typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)) return value;
  problems.push(`${where}: category must be one of ${CATEGORIES.join(', ')}, got ${describe(value)}`);
  return undefined;
}

/** Checks text, choices, answer and note, shared by board clues and the final clue. */
function checkQuestion(clue: JsonObject, where: string, problems: string[], texts: Map<string, string>) {
  if ('text' in clue && checkString(clue.text, 'text', MAX_CLUE_TEXT_LENGTH, where, problems)) {
    const key = normalizeText(clue.text);
    const first = texts.get(key);
    if (first !== undefined) problems.push(`${where}: same text as ${first}`);
    else texts.set(key, where);
  }

  if ('note' in clue) checkString(clue.note, 'note', MAX_NOTE_LENGTH, where, problems);

  const choices = clue.choices;
  if ('choices' in clue) {
    if (!Array.isArray(choices)) {
      problems.push(`${where}: choices must be an array, got ${describe(choices)}`);
    } else {
      if (choices.length !== CHOICES_PER_CLUE) {
        problems.push(`${where}: has ${choices.length} choices, it needs exactly ${CHOICES_PER_CLUE}`);
      }
      const seen = new Map<string, number>();
      choices.forEach((choice: unknown, index) => {
        const choiceWhere = `${where}, choice ${index + 1}`;
        if (!checkString(choice, 'choice', MAX_CHOICE_LENGTH, choiceWhere, problems)) return;
        const key = normalizeText(choice);
        const first = seen.get(key);
        if (first !== undefined) problems.push(`${choiceWhere}: same as choice ${first + 1}`);
        else seen.set(key, index);
      });
    }
  }

  if (!('answer' in clue)) return;
  const answer = clue.answer;
  if (typeof answer === 'number') {
    const count = Array.isArray(choices) ? choices.length : CHOICES_PER_CLUE;
    if (!Number.isInteger(answer) || answer < 0 || answer >= count) {
      problems.push(`${where}: answer index must be a whole number from 0 to ${count - 1}, got ${answer}`);
    }
  } else if (typeof answer === 'string') {
    if (Array.isArray(choices) && !choices.includes(answer)) {
      problems.push(`${where}: answer ${quote(answer)} is not one of the choices (it must match exactly)`);
    }
  } else {
    problems.push(`${where}: answer must be a choice index or the correct choice's text, got ${describe(answer)}`);
  }
}

export function validateShowLevel(input: unknown): string[] {
  const problems: string[] = [];
  if (!isObject(input)) return [`Level: must be a JSON object, got ${describe(input)}`];
  checkKeys(input, LEVEL_KEYS, LEVEL_KEYS, 'Level', problems);

  if ('day' in input) {
    const day = input.day;
    if (typeof day !== 'number' || !Number.isSafeInteger(day) || day < 1) {
      problems.push(`Level: day must be a positive integer, got ${describe(day)}`);
    }
  }

  const texts = new Map<string, string>();
  const categories = new Map<string, number>();

  if ('categories' in input) {
    const columns = input.categories;
    if (!Array.isArray(columns)) {
      problems.push(`Level: categories must be an array, got ${describe(columns)}`);
    } else {
      if (columns.length !== COLUMNS_PER_LEVEL) {
        problems.push(`Level: has ${columns.length} categories, it needs exactly ${COLUMNS_PER_LEVEL}`);
      }
      columns.forEach((column: unknown, columnIndex) => {
        const where = `Category ${columnIndex + 1}`;
        if (!isObject(column)) {
          problems.push(`${where}: must be an object, got ${describe(column)}`);
          return;
        }
        checkKeys(column, COLUMN_KEYS, COLUMN_KEYS, where, problems);
        if ('category' in column) {
          const category = checkCategory(column.category, where, problems);
          if (category !== undefined) {
            const first = categories.get(category);
            if (first !== undefined) problems.push(`${where}: Category ${quote(category)} is already used by Category ${first + 1}`);
            else categories.set(category, columnIndex);
          }
        }
        if ('title' in column) checkString(column.title, 'title', MAX_TITLE_LENGTH, where, problems);
        if (!('clues' in column)) return;
        const clues = column.clues;
        if (!Array.isArray(clues)) {
          problems.push(`${where}: clues must be an array, got ${describe(clues)}`);
          return;
        }
        if (clues.length !== CLUE_VALUES.length) {
          problems.push(`${where}: has ${clues.length} clues, it needs exactly ${CLUE_VALUES.length}`);
        }
        clues.forEach((clue: unknown, row) => {
          const clueWhere = `${where}, clue ${row + 1}`;
          if (!isObject(clue)) {
            problems.push(`${clueWhere}: must be an object, got ${describe(clue)}`);
            return;
          }
          checkKeys(clue, CLUE_KEYS, CLUE_REQUIRED, clueWhere, problems);
          const expected = CLUE_VALUES[row];
          if ('value' in clue && clue.value !== expected) {
            problems.push(`${clueWhere}: value must be ${expected ?? 'one of ' + CLUE_VALUES.join(', ')}, got ${describe(clue.value)}`);
          }
          checkQuestion(clue, clueWhere, problems, texts);
        });
      });
    }
  }

  if ('final' in input) {
    const final = input.final;
    if (!isObject(final)) {
      problems.push(`Final: must be an object, got ${describe(final)}`);
    } else {
      checkKeys(final, FINAL_KEYS, FINAL_REQUIRED, 'Final', problems);
      if ('category' in final) checkCategory(final.category, 'Final', problems);
      if ('title' in final) checkString(final.title, 'title', MAX_TITLE_LENGTH, 'Final', problems);
      checkQuestion(final, 'Final', problems, texts);
    }
  }

  return problems;
}

/** Every clue text in a (valid) Level, board first, then the final. */
export function clueTexts(level: { categories: { clues: { text: string }[] }[]; final: { text: string } }): string[] {
  return [...level.categories.flatMap((column) => column.clues.map((clue) => clue.text)), level.final.text];
}
