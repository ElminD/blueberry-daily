// Finish the Line. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { pointsOf, score, type LineDetail } from './score';

/** How many puzzles there are. A test keeps this equal to the count in puzzles.json. */
export const LINE_PUZZLES = 16;

function square(mark: number): string {
  return mark >= 80 ? '\u{1F7E9}' : mark >= 50 ? '\u{1F7E8}' : '\u{1F7E5}';
}

export const game: MiniGame<LineDetail> = {
  ...score,
  name: 'Finish the Line',
  line: 'Draw where the chart goes',
  firstDay: 12,
  puzzles: LINE_PUZZLES,
  label: (detail) => `${pointsOf(detail)} of 100`,
  share: (detail) => [detail.marks.map(square).join(''), `Average ${pointsOf(detail)} of 100`],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
