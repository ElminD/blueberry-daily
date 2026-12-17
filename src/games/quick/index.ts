// Quick Ten. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { label, rightCount, shareSquares } from './rules';
import { score, type QuickDetail } from './score';

/** How many puzzles there are. A test checks it against puzzles.json, which stays out of the main bundle. */
export const PUZZLE_COUNT = 30;

export const game: MiniGame<QuickDetail> = {
  ...score,
  name: 'Quick Ten',
  line: 'Ten fast trivia questions',
  firstDay: 12,
  puzzles: PUZZLE_COUNT,
  label: (detail) => label(detail.marks),
  share: (detail) => [shareSquares(detail.marks), `${rightCount(detail.marks)} of 10 right`],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
