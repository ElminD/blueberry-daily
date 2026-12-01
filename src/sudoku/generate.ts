// A seeded, deterministic puzzle generator: the same day always gives the same
// Level, on any machine. Used by scripts/sudoku/generate.mjs to write the Level
// files; the app never generates puzzles itself.
import { CELL_COUNT, PEERS, countFilled, formatGrid } from './grid';
import { ALLOWED_TECHNIQUES, GIVENS_RANGE, difficultyForDay, measureDifficulty, type Difficulty } from './difficulty';
import { solveLogically } from './logic';
import { countSolutions } from './solver';
import type { SudokuLevel } from './types';

/** A random number generator: each call gives a float in [0, 1). */
export type Random = () => number;

/** Mulberry32: tiny, fast and identical on every JavaScript engine. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash of a string, as a 32-bit seed. */
export function seedFor(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

function randomInt(min: number, max: number, random: Random): number {
  return min + Math.floor(random() * (max - min + 1));
}

/** A random complete, valid grid. */
export function randomSolution(random: Random): number[] {
  const cells = new Array<number>(CELL_COUNT).fill(0);
  const fill = (cell: number): boolean => {
    if (cell === CELL_COUNT) return true;
    for (const digit of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
      if (PEERS[cell]!.some((peer) => cells[peer] === digit)) continue;
      cells[cell] = digit;
      if (fill(cell + 1)) return true;
    }
    cells[cell] = 0;
    return false;
  };
  fill(0);
  return cells;
}

/**
 * Empties cells of a solution in random order, in pairs mirrored through the
 * center (the classic look), keeping each removal only while the puzzle stays
 * solvable with the techniques the difficulty allows. Stops at `target` Givens.
 */
function carve(solution: readonly number[], target: number, difficulty: Difficulty, random: Random): number[] {
  const puzzle = [...solution];
  const allowed = ALLOWED_TECHNIQUES[difficulty];
  const order = shuffle(
    Array.from({ length: 41 }, (_, i) => i),
    random,
  );
  for (const cell of order) {
    const pair = cell === 40 ? [40] : [cell, CELL_COUNT - 1 - cell];
    if (countFilled(puzzle) - pair.length < target) continue;
    const saved = pair.map((c) => puzzle[c]!);
    for (const c of pair) puzzle[c] = 0;
    if (!solveLogically(puzzle, allowed).solved) {
      pair.forEach((c, i) => {
        puzzle[c] = saved[i]!;
      });
    }
    if (countFilled(puzzle) === target) break;
  }
  return puzzle;
}

/** How many tries a day gets before the generator gives up (it never has needed close to this many). */
export const MAX_ATTEMPTS = 500;

/** The Level for a day: same day, same puzzle, every time. */
export function generateLevel(day: number): SudokuLevel {
  const difficulty = difficultyForDay(day);
  const [min, max] = GIVENS_RANGE[difficulty];
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const random = seededRandom(seedFor(`blueberry-daily sudoku day ${day} attempt ${attempt}`));
    const solution = randomSolution(random);
    // Hard aims low and keeps whatever its techniques allow; easy and medium stop at a random count in their range.
    const target = difficulty === 'hard' ? randomInt(min, min + 2, random) : randomInt(min, max, random);
    const puzzle = carve(solution, target, difficulty, random);
    if (measureDifficulty(puzzle) !== difficulty) continue;
    if (countSolutions(puzzle, 2) !== 1) continue;
    return { day, difficulty, givens: formatGrid(puzzle), solution: formatGrid(solution) };
  }
  throw new Error(`Could not generate a ${difficulty} Sudoku for day ${day} in ${MAX_ATTEMPTS} attempts`);
}
