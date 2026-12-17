// Four of a Kind. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { score } from './score';

export const game: MiniGame = {
  ...score,
  name: 'Four of a Kind',
  line: 'Sort 16 words into 4 groups',
  firstDay: 12,
  puzzles: 0,
  label: () => '',
  share: () => [],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
