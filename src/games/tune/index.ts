// First Notes. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { labelOf, shareSquares } from './rules';
import { isWon, score, triesOf, type TuneDetail } from './score';

/** How many puzzles there are. A test checks it matches puzzles.ts, which stays out of the main bundle. */
export const PUZZLE_COUNT = 28;

export const game: MiniGame<TuneDetail> = {
  ...score,
  name: 'First Notes',
  line: 'Name the tune',
  firstDay: 12,
  puzzles: PUZZLE_COUNT,
  label: labelOf,
  share: (detail) => [shareSquares(detail.marks), isWon(detail) ? `Named it on try ${triesOf(detail)} of 6` : 'Stumped by this one'],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
