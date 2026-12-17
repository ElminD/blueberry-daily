// How Treat Trail is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** What a finished play keeps: the order she found everything in, and which she sniffed. */
export interface TrailDetail {
  /** Item numbers (0 is the Big Treat, then the words) in the order found. A whole set, each once. */
  order: number[];
  /** The items Blueberry sniffed out for her, in the order she asked. Each at most once. */
  sniffs: number[];
}

/** 6 to 8 words and the Big Treat. */
export const MIN_ITEMS = 7;
export const MAX_ITEMS = 9;
export const SNIFF_COST = 12;
export const FLOOR_POINTS = 20;

export function pointsFor(sniffCount: number): number {
  return Math.max(FLOOR_POINTS, 100 - SNIFF_COST * sniffCount);
}

function wholeNumbers(value: unknown, limit: number): number[] | null {
  if (!Array.isArray(value) || value.length > limit) return null;
  for (const n of value) if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= limit) return null;
  return value as number[];
}

export const score: GameScore<TrailDetail> = {
  id: 'search',
  read(detail) {
    if (typeof detail !== 'object' || detail === null) return null;
    const { order, sniffs } = detail as { order?: unknown; sniffs?: unknown };
    const found = wholeNumbers(order, MAX_ITEMS);
    const sniffed = wholeNumbers(sniffs, MAX_ITEMS);
    if (!found || !sniffed) return null;
    const count = found.length;
    if (count < MIN_ITEMS || count > MAX_ITEMS) return null;
    // Every item found exactly once.
    if (new Set(found).size !== count || found.some((n) => n >= count)) return null;
    // A sniff is of a real item, at most once each.
    if (new Set(sniffed).size !== sniffed.length || sniffed.some((n) => n >= count)) return null;
    return { order: found.slice(), sniffs: sniffed.slice() };
  },
  points: (detail) => pointsFor(detail.sniffs.length),
};
