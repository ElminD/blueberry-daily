// A brute-force solver: backtracking over candidate bitmasks, always filling the
// cell with the fewest options first. It is the independent check that a puzzle
// has exactly one solution; the human-style solver in logic.ts grades difficulty.
import { CELL_COUNT, PEERS, type Cells } from './grid';

/** Bits 1 to 9 set: every digit allowed. */
export const ALL_DIGITS_MASK = 0b1111111110;

export function bitCount(mask: number): number {
  let count = 0;
  for (let m = mask; m !== 0; m &= m - 1) count += 1;
  return count;
}

interface SearchState {
  cells: number[];
  /** Digits each cell may still take, given the filled cells. */
  options: number[];
}

/** Candidate masks for a grid, or null if a filled cell already clashes with a peer. */
function startSearch(cells: Cells): SearchState | null {
  const grid = [...cells];
  const options = new Array<number>(CELL_COUNT).fill(ALL_DIGITS_MASK);
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    const value = grid[cell]!;
    if (value === 0) continue;
    for (const peer of PEERS[cell]!) if (grid[peer] === value) return null;
    for (const peer of PEERS[cell]!) options[peer]! &= ~(1 << value);
  }
  return { cells: grid, options };
}

/**
 * Counts solutions, stopping once `limit` are found (2 is enough to tell
 * "unique" from "not unique"). `onSolution` sees each solution found.
 */
function search(state: SearchState, limit: number, onSolution?: (cells: number[]) => void): number {
  const { cells, options } = state;
  let best = -1;
  let bestCount = 10;
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    if (cells[cell] !== 0) continue;
    const count = bitCount(options[cell]!);
    if (count === 0) return 0;
    if (count < bestCount) {
      best = cell;
      bestCount = count;
      if (count === 1) break;
    }
  }
  if (best === -1) {
    onSolution?.([...cells]);
    return 1;
  }

  let found = 0;
  const mask = options[best]!;
  for (let digit = 1; digit <= 9 && found < limit; digit += 1) {
    if ((mask & (1 << digit)) === 0) continue;
    const saved = PEERS[best]!.map((peer) => options[peer]!);
    cells[best] = digit;
    for (const peer of PEERS[best]!) options[peer]! &= ~(1 << digit);
    found += search(state, limit - found, onSolution);
    cells[best] = 0;
    PEERS[best]!.forEach((peer, i) => {
      options[peer] = saved[i]!;
    });
  }
  return found;
}

/** How many solutions the grid has, counting no further than `limit` (default 2). */
export function countSolutions(cells: Cells, limit = 2): number {
  const state = startSearch(cells);
  return state ? search(state, limit) : 0;
}

/** The first solution found, or null if there is none. */
export function solve(cells: Cells): number[] | null {
  const state = startSearch(cells);
  if (!state) return null;
  let solution: number[] | null = null;
  search(state, 1, (found) => {
    solution = found;
  });
  return solution;
}
