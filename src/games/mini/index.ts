// Tiny Crossword. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { score, type MiniDetail } from './score';

function time(seconds: number): string {
  const s = seconds % 60;
  return `${Math.floor(seconds / 60)}:${s < 10 ? '0' : ''}${s}`;
}

function checksText(checks: number): string {
  return checks === 0 ? 'No Checks' : checks === 1 ? '1 Check' : `${checks} Checks`;
}

export const game: MiniGame<MiniDetail> = {
  ...score,
  name: 'Tiny Crossword',
  line: 'A 5x5 crossword',
  firstDay: 12,
  // Must equal PUZZLES.length in puzzles.ts (a test checks it).
  puzzles: 30,
  label: (detail) => (detail.shown ? 'Answers shown' : `Solved in ${time(detail.seconds)}`),
  share: (detail) =>
    detail.shown ? ['Peeked at the answers'] : [`Solved in ${time(detail.seconds)}`, checksText(detail.checks)],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
