// Word Lattice. The plan is in docs/MORE-GAMES.md.
import { lazy } from 'react';
import type { MiniGame } from '../types';
import { MAX_SWAPS, SIZE, tileAt, type SwapDetail } from './rules';
import { score } from './score';

/** One square for each tile: how early it fell into place. Never a letter. */
function lattice(locks: readonly number[]): string[] {
  const rows: string[] = [];
  for (let r = 0; r < SIZE; r++) {
    let row = '';
    for (let c = 0; c < SIZE; c++) {
      const tile = tileAt(r, c);
      const swap = tile < 0 ? null : locks[tile];
      row += swap === null ? '⬜' : swap < 0 ? '⬛' : swap <= 5 ? '🟩' : swap <= 10 ? '🟨' : '🟧';
    }
    rows.push(row);
  }
  return rows;
}

export const game: MiniGame<SwapDetail> = {
  ...score,
  name: 'Word Lattice',
  line: 'Swap letters to fix six words',
  firstDay: 12,
  /** The number of puzzles in puzzles.ts; a test checks it. */
  puzzles: 30,
  label: (d) => (d.solved ? `Solved in ${d.swaps} swaps` : `${d.words} of 6 words`),
  share: (d) => [
    d.solved ? `${MAX_SWAPS - d.swaps} swaps left over` : `Out of swaps, ${d.words} of 6 words`,
    ...lattice(d.locks),
  ],
  Play: lazy(() => import('./Play').then((m) => ({ default: m.Play }))),
  Result: lazy(() => import('./Result').then((m) => ({ default: m.Result }))),
};
