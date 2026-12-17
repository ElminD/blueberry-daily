// Treat Trail. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { score, type TrailDetail } from './score';

/** The mark for each word in the order it was found: green, yellow when sniffed, a blueberry for the Big Treat. */
export function shareMarks(detail: TrailDetail): string {
  return detail.order
    .map((item) => (detail.sniffs.includes(item) ? '🟨' : item === 0 ? '🫐' : '🟩'))
    .join('');
}

export const game: MiniGame<TrailDetail> = {
  ...score,
  name: 'Treat Trail',
  line: 'Find every word on the theme',
  firstDay: 12,
  // Kept equal to the number of puzzles in puzzles.json by the tests.
  puzzles: 30,
  label: (detail) =>
    detail.sniffs.length === 0
      ? `All ${detail.order.length} found`
      : `All ${detail.order.length} found, ${detail.sniffs.length} ${detail.sniffs.length === 1 ? 'sniff' : 'sniffs'}`,
  share: (detail) => [
    shareMarks(detail),
    detail.sniffs.length === 0 ? 'No sniffs' : `${detail.sniffs.length} ${detail.sniffs.length === 1 ? 'sniff' : 'sniffs'} 🐾`,
  ],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
