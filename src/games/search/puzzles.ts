import data from './puzzles.json';
import type { SearchPuzzle } from './rules';

export const PUZZLES = data as unknown as SearchPuzzle[];

/** Puzzle 1 is the first day; after the last one it starts over. */
export function puzzleFor(number: number): SearchPuzzle {
  const index = (((Math.floor(number) || 1) - 1) % PUZZLES.length + PUZZLES.length) % PUZZLES.length;
  return PUZZLES[index];
}
