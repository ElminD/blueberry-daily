// How Finish the Line is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** Three charts a day. */
export const CHARTS_PER_DAY = 3;

/** A finished day: what each of the three charts scored, 0 to 100, in the order they were played. */
export interface LineDetail {
  marks: number[];
}

function isMark(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;
}

export function readDetail(detail: unknown): LineDetail | null {
  if (typeof detail !== 'object' || detail === null) return null;
  const { marks } = detail as { marks?: unknown };
  if (!Array.isArray(marks) || marks.length !== CHARTS_PER_DAY || !marks.every(isMark)) return null;
  return { marks: [...marks] };
}

/** The day's points: the average of the three charts, rounded. */
export function pointsOf(detail: LineDetail): number {
  const total = detail.marks.reduce((sum, mark) => sum + mark, 0);
  return Math.round(total / detail.marks.length);
}

export const score: GameScore<LineDetail> = {
  id: 'line',
  read: readDetail,
  points: pointsOf,
};
