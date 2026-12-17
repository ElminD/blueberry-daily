// Cat Senses. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { pointsText } from './labels';
import { score, type SensesDetail } from './score';

function square(points: number): string {
  return points >= 80 ? '\u{1F7E9}' : points >= 50 ? '\u{1F7E8}' : '\u{1F7E5}';
}

export const game: MiniGame<SensesDetail> = {
  ...score,
  name: 'Cat Senses',
  line: 'Five tests of your senses',
  firstDay: 12,
  puzzles: 365,
  label: (detail) => pointsText(score.points(detail)),
  share: (detail) => [detail.scores.map(square).join(''), `Average ${score.points(detail)}`],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};

