// How First Notes is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** Notes heard on each try: one note's worth, then more with every miss. */
export const NOTE_COUNTS = [1, 2, 4, 7, 11, 16] as const;
export const MAX_TRIES = NOTE_COUNTS.length;

/** Points for naming the tune on try 1 to 6. Missing it scores 0. */
export const TRY_POINTS = [100, 85, 70, 55, 40, 25] as const;

/**
 * The detail of a finished day: one character per try, in order.
 *   m  a wrong guess
 *   s  a skip (she asked to hear more)
 *   w  the right guess, always the last character
 * A day that ends without a w used all six tries.
 */
export interface TuneDetail {
  marks: string;
}

export function isMarks(value: unknown): value is string {
  return typeof value === 'string' && (/^[ms]{0,5}w$/.test(value) || /^[ms]{6}$/.test(value));
}

export function isWon(detail: TuneDetail): boolean {
  return detail.marks.endsWith('w');
}

export function triesOf(detail: TuneDetail): number {
  return detail.marks.length;
}

export const score: GameScore<TuneDetail> = {
  id: 'tune',
  read(detail) {
    if (detail === null || typeof detail !== 'object') return null;
    const marks = (detail as { marks?: unknown }).marks;
    return isMarks(marks) ? { marks } : null;
  },
  points: (detail) => (isWon(detail) ? TRY_POINTS[detail.marks.length - 1] : 0),
};
