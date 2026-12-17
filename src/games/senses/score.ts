// How Cat Senses is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** A finished play: each round's 0 to 100, and one number about each answer for the results. */
export interface SensesDetail {
  scores: number[];
  facts: number[];
}

export const score: GameScore<SensesDetail> = {
  id: 'senses',
  read(detail) {
    if (typeof detail !== 'object' || detail === null) return null;
    const { scores, facts } = detail as { scores?: unknown; facts?: unknown };
    if (!Array.isArray(scores) || scores.length !== 5) return null;
    if (!Array.isArray(facts) || facts.length !== 5) return null;
    if (!scores.every((s) => typeof s === 'number' && Number.isInteger(s) && s >= 0 && s <= 100)) return null;
    if (!facts.every((f) => typeof f === 'number' && Number.isFinite(f) && f >= 0 && f <= 100000)) return null;
    return { scores: scores.slice(), facts: facts.slice() };
  },
  points(detail) {
    const total = detail.scores.reduce((a, b) => a + b, 0);
    return Math.max(0, Math.min(100, Math.round(total / 5)));
  },
};
