import { RARITY_POINTS, type AnswerBankEntry, type Level, type Prompt } from '../levels/types';

/** How well a finished Level went, used to pick Blueberry's Score Reaction. */
export type ScoreBand = 'low' | 'good' | 'great';

/**
 * Share of the Level's maximum score needed for a "good" band. Below it is "low".
 * A first guess: tune once real Levels have been played.
 */
export const GOOD_BAND_MIN_SHARE = 0.35;
/**
 * Share of the Level's maximum score needed for a "great" band.
 * A first guess: tune once real Levels have been played.
 */
export const GREAT_BAND_MIN_SHARE = 0.65;

/** Points for an accepted answer, from its Rarity. */
export function pointsFor(entry: Pick<AnswerBankEntry, 'rarity'>): number {
  return RARITY_POINTS[entry.rarity];
}

/** The most a Prompt can score: the points of the rarest answer in its Answer Bank. */
export function maxPromptPoints(prompt: Prompt): number {
  return prompt.answerBank.reduce((best, entry) => Math.max(best, pointsFor(entry)), 0);
}

/** The most a Level can score: the rarest answer of every Prompt. */
export function maxLevelPoints(level: Level): number {
  return level.prompts.reduce((sum, prompt) => sum + maxPromptPoints(prompt), 0);
}

/** Total points over a Level's Prompt outcomes (a timed-out Prompt counts as 0 points). */
export function levelTotal(outcomes: ReadonlyArray<{ points: number }>): number {
  return outcomes.reduce((sum, outcome) => sum + outcome.points, 0);
}

/** The band for a Level total, as a share of the Level's maximum. */
export function scoreBand(total: number, max: number): ScoreBand {
  if (max <= 0) return 'low';
  const share = total / max;
  if (share >= GREAT_BAND_MIN_SHARE) return 'great';
  if (share >= GOOD_BAND_MIN_SHARE) return 'good';
  return 'low';
}
