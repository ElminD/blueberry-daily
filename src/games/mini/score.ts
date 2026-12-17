// How Tiny Crossword is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** What a finished play keeps. */
export interface MiniDetail {
  /** Whole seconds on the clock. */
  seconds: number;
  /** How many times she pressed Check. */
  checks: number;
  /** True when she used Show answers. */
  shown: boolean;
}

/** The longest time a finish can show; a longer clock is shown as this. */
export const MAX_SECONDS = 6 * 60 * 60;
const MAX_CHECKS = 99;

function whole(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** 100 up to 1:00, then 1 off for every 4 seconds, never under 40; 10 off for each Check, never under 20. */
export function pointsFor(detail: MiniDetail): number {
  if (detail.shown) return 0;
  const late = Math.max(0, detail.seconds - 60);
  const base = Math.max(40, 100 - Math.floor(late / 4));
  return Math.max(20, base - 10 * detail.checks);
}

export const score: GameScore<MiniDetail> = {
  id: 'mini',
  read(detail: unknown): MiniDetail | null {
    if (typeof detail !== 'object' || detail === null) return null;
    const d = detail as Record<string, unknown>;
    if (!whole(d.seconds, 1, MAX_SECONDS) || !whole(d.checks, 0, MAX_CHECKS) || typeof d.shown !== 'boolean') return null;
    return { seconds: d.seconds, checks: d.checks, shown: d.shown };
  },
  points: pointsFor,
};
