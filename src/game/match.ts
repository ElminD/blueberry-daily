import type { AnswerBank, AnswerBankEntry } from '../levels/types';
import { normalizeAnswer } from './normalize';

/** How an accepted answer was matched: exactly (after normalizing), or by forgiving a typo. */
export type MatchVia = 'exact' | 'typo';

export type MatchResult =
  /** Nothing to check: the input was empty, whitespace or punctuation only. Not a miss. */
  | { status: 'empty' }
  /** The input is not in the Answer Bank. */
  | { status: 'miss' }
  | {
      status: 'match';
      entry: AnswerBankEntry;
      /** Position of the entry in the Answer Bank. */
      entryIndex: number;
      /** The answer or alias that matched, as written in the Answer Bank. */
      matchedText: string;
      via: MatchVia;
      /** Edits forgiven: 0 for an exact match. */
      distance: number;
    };

/** Inputs this long or shorter (letters and digits, spaces removed) get no typo budget. */
export const NO_TYPO_MAX_LENGTH = 3;
/** Inputs this long or shorter (and longer than NO_TYPO_MAX_LENGTH) get one forgiven edit; longer ones get two. */
export const ONE_TYPO_MAX_LENGTH = 7;

/**
 * Edits forgiven when comparing strings of this length. Measured on the shorter
 * of the two strings, without spaces, so a short answer like "Lab" never
 * absorbs a typo even when the input is longer.
 */
export function typoBudget(length: number): number {
  if (length <= NO_TYPO_MAX_LENGTH) return 0;
  if (length <= ONE_TYPO_MAX_LENGTH) return 1;
  return 2;
}

/**
 * Damerau-Levenshtein distance (optimal string alignment): insertions,
 * deletions, substitutions and swaps of two neighboring characters each count
 * as one edit. Returns early with `limit + 1` once the distance is known to
 * exceed `limit`.
 */
export function editDistance(a: string, b: string, limit = Infinity): number {
  const x = Array.from(a);
  const y = Array.from(b);
  if (Math.abs(x.length - y.length) > limit) return limit + 1;
  if (x.length === 0) return y.length;
  if (y.length === 0) return x.length;

  let beforePrevious: number[] = [];
  let previous = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      let value = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
        value = Math.min(value, beforePrevious[j - 2]! + 1);
      }
      current.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > limit) return limit + 1;
    beforePrevious = previous;
    previous = current;
  }
  return previous[y.length]!;
}

const DIGITS_ONLY = /^\p{N}+$/u;

/** The comparable key for matching: normalized, then with all spaces removed. */
export function matchKey(text: string): string {
  return normalizeAnswer(text).replace(/ /g, '');
}

/** Plural endings tried in the exact stage, as [plural ending, singular ending]. */
const PLURAL_ENDINGS: ReadonlyArray<readonly [string, string]> = [
  ['ies', 'y'],
  ['es', ''],
  ['s', ''],
];

/** Shortest singular form that may gain or lose a plural ending. */
const MIN_PLURAL_STEM = 3;

/** True when one key is a simple plural of the other ("poodles" and "poodle", "puppies" and "puppy"). */
function isPluralPair(a: string, b: string): boolean {
  return pluralOf(a, b) || pluralOf(b, a);
}

function pluralOf(plural: string, singular: string): boolean {
  if (singular.length < MIN_PLURAL_STEM || DIGITS_ONLY.test(singular)) return false;
  return PLURAL_ENDINGS.some(
    ([pluralEnding, singularEnding]) =>
      plural.endsWith(pluralEnding) &&
      singular.endsWith(singularEnding) &&
      plural.slice(0, plural.length - pluralEnding.length) ===
        singular.slice(0, singular.length - singularEnding.length),
  );
}

interface Candidate {
  entry: AnswerBankEntry;
  entryIndex: number;
  text: string;
  key: string;
}

function candidates(answerBank: AnswerBank): Candidate[] {
  return answerBank.flatMap((entry, entryIndex) =>
    [entry.answer, ...(entry.aliases ?? [])]
      .map((text) => ({ entry, entryIndex, text, key: matchKey(text) }))
      .filter((candidate) => candidate.key !== ''),
  );
}

/**
 * Picks the best of several candidates at the same closeness: the lowest
 * Rarity (an ambiguous input never earns the rarer answer), then the earliest
 * in the Answer Bank.
 */
function pickSafest(found: Candidate[]): Candidate | undefined {
  let best: Candidate | undefined;
  for (const candidate of found) {
    if (
      best === undefined ||
      candidate.entry.rarity < best.entry.rarity ||
      (candidate.entry.rarity === best.entry.rarity && candidate.entryIndex < best.entryIndex)
    ) {
      best = candidate;
    }
  }
  return best;
}

/**
 * Length used for the typo budget. A trailing "s" is not counted, so the plural
 * of a short word ("rats") gets no more budget than the word itself and cannot
 * reach "cats".
 */
function budgetLength(key: string): number {
  const length = Array.from(key).length;
  return key.endsWith('s') ? length - 1 : length;
}

/** The edit distance between two keys if it fits the typo budget, otherwise Infinity. */
function typoDistance(input: string, answer: string): number {
  const budget = typoBudget(Math.min(budgetLength(input), budgetLength(answer)));
  if (budget === 0) return Infinity;
  const distance = editDistance(input, answer, budget);
  return distance <= budget ? distance : Infinity;
}

function toMatch(candidate: Candidate, via: MatchVia, distance: number): MatchResult {
  return {
    status: 'match',
    entry: candidate.entry,
    entryIndex: candidate.entryIndex,
    matchedText: candidate.text,
    via,
    distance,
  };
}

/**
 * Checks what the Recipient typed against a Prompt's Answer Bank.
 *
 * 1. Exact stage: the normalized input equals an answer or alias with spaces
 *    ignored ("Jay Z" for "Jay-Z"), or is a simple singular or plural of one
 *    ("poodles" for "Poodle").
 * 2. Typo stage, only when nothing matched exactly: the closest answer or alias
 *    within the typo budget (see `typoBudget`). Ties between entries go to the
 *    lower Rarity. Inputs or answers made only of digits are never typo-matched.
 */
export function matchAnswer(input: string, answerBank: AnswerBank): MatchResult {
  const key = matchKey(input);
  if (key === '') return { status: 'empty' };

  const all = candidates(answerBank);

  const exact = pickSafest(all.filter((candidate) => candidate.key === key));
  if (exact) return toMatch(exact, 'exact', 0);

  const plural = pickSafest(all.filter((candidate) => isPluralPair(key, candidate.key)));
  if (plural) return toMatch(plural, 'exact', 0);

  if (DIGITS_ONLY.test(key)) return { status: 'miss' };

  // A typo in a plural ("beagels") is checked against the singular too.
  const singularKey = key.endsWith('s') && key.length > MIN_PLURAL_STEM + 1 ? key.slice(0, -1) : null;

  let bestDistance = Infinity;
  let closest: Candidate[] = [];
  for (const candidate of all) {
    if (DIGITS_ONLY.test(candidate.key)) continue;
    const distance = Math.min(
      typoDistance(key, candidate.key),
      singularKey === null ? Infinity : typoDistance(singularKey, candidate.key),
    );
    if (!Number.isFinite(distance)) continue;
    if (distance < bestDistance) {
      bestDistance = distance;
      closest = [candidate];
    } else if (distance === bestDistance) {
      closest.push(candidate);
    }
  }
  const typo = pickSafest(closest);
  return typo ? toMatch(typo, 'typo', bestDistance) : { status: 'miss' };
}
