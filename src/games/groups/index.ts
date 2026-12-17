// Four of a Kind. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { SQUARES } from './rules';
import { groupsFound, mistakesOf, score, type GroupsDetail } from './score';

/** How many puzzles there are. A test checks it matches puzzles.ts, which stays out of the main bundle. */
export const PUZZLE_COUNT = 30;

export const game: MiniGame<GroupsDetail> = {
  ...score,
  name: 'Four of a Kind',
  line: 'Sort 16 words into 4 groups',
  firstDay: 12,
  puzzles: PUZZLE_COUNT,
  label: (detail) => `${groupsFound(detail)} of 4`,
  share: (detail) => {
    const mistakes = mistakesOf(detail);
    const summary = detail.solved
      ? mistakes === 0
        ? 'Sorted with no mistakes'
        : `Sorted with ${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`
      : `Found ${groupsFound(detail)} of 4 groups`;
    return [summary, ...detail.rows.map((row) => row.map((level) => SQUARES[level]).join(''))];
  },
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
