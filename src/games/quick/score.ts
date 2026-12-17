// How Quick Ten is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';
import { isMarks, pointsOfMarks } from './rules';

/** The detail of a finished day: one character per question, see Mark in rules.ts. */
export interface QuickDetail {
  marks: string;
}

export const score: GameScore<QuickDetail> = {
  id: 'quick',
  read(detail) {
    if (detail === null || typeof detail !== 'object') return null;
    const marks = (detail as { marks?: unknown }).marks;
    return isMarks(marks) ? { marks } : null;
  },
  points: (detail) => pointsOfMarks(detail.marks),
};
