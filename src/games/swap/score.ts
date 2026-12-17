// How Word Lattice is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';
import { MAX_SWAPS, PAR_SWAPS, TILE_COUNT, WORD_COUNT, type SwapDetail } from './rules';

const isCount = (n: unknown, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;

export const score: GameScore<SwapDetail> = {
  id: 'swap',

  read(detail) {
    if (typeof detail !== 'object' || detail === null) return null;
    const { solved, swaps, words, locks } = detail as Record<string, unknown>;
    if (typeof solved !== 'boolean' || !isCount(swaps, MAX_SWAPS) || !isCount(words, WORD_COUNT)) return null;
    if (!Array.isArray(locks) || locks.length !== TILE_COUNT) return null;
    for (const n of locks) if (n !== -1 && !isCount(n, swaps)) return null;
    const unsolved = locks.filter((n) => n === -1).length;
    if (solved) {
      // Every puzzle needs at least 10 swaps, and every tile ends up right.
      if (swaps < PAR_SWAPS || words !== WORD_COUNT || unsolved > 0) return null;
    } else {
      // A loss is only called when the last swap is used. The tiles that are right must
      // be enough to make the whole words claimed, and some tile must be wrong.
      if (swaps !== MAX_SWAPS || words >= WORD_COUNT || unsolved === 0) return null;
      if (TILE_COUNT - unsolved < wordTiles(words)) return null;
    }
    return { solved, swaps, words, locks: locks.slice() as number[] };
  },

  points(detail) {
    if (detail.solved) return Math.min(100, 50 + 10 * (MAX_SWAPS - detail.swaps));
    return 5 * detail.words;
  },
};

/** The fewest tiles that can make up this many whole words: each crossing is shared by an across and a down word. */
function wordTiles(words: number): number {
  return [0, 5, 9, 13, 16, 19][words];
}
