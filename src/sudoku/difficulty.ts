// How hard a Sudoku Level is, measured from the puzzle itself, and which
// difficulty each day gets.
//
//   easy    36 to 40 Givens; solvable with singles alone (naked and hidden singles)
//   medium  30 to 34 Givens; solvable with singles alone, but naked singles alone get stuck,
//           so she has to scan rows, columns and boxes for a digit's only place
//   hard    24 to 30 Givens; singles alone get stuck, and at least one of locked candidates,
//           naked pairs, hidden pairs or naked triples is needed; nothing beyond those
//           (no X-wings, chains or guessing)
import { countFilled, type Cells } from './grid';
import { SINGLES, TECHNIQUES, solveLogically, type Technique } from './logic';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** Inclusive range of Givens for each difficulty. */
export const GIVENS_RANGE: Readonly<Record<Difficulty, readonly [number, number]>> = {
  easy: [36, 40],
  medium: [30, 34],
  hard: [24, 30],
};

/** The techniques a puzzle of each difficulty may need. */
export const ALLOWED_TECHNIQUES: Readonly<Record<Difficulty, readonly Technique[]>> = {
  easy: SINGLES,
  medium: SINGLES,
  hard: TECHNIQUES,
};

/** The difficulty the puzzle meets, or null if it fits none (too hard, too easy for its Givens, or unsolvable). */
export function measureDifficulty(cells: Cells): Difficulty | null {
  const givens = countFilled(cells);
  const inRange = (difficulty: Difficulty) =>
    givens >= GIVENS_RANGE[difficulty][0] && givens <= GIVENS_RANGE[difficulty][1];

  if (solveLogically(cells, SINGLES).solved) {
    if (inRange('easy')) return 'easy';
    const nakedOnly = solveLogically(cells, ['naked-single']).solved;
    if (inRange('medium') && !nakedOnly) return 'medium';
    return null;
  }
  if (solveLogically(cells, TECHNIQUES).solved && inRange('hard')) return 'hard';
  return null;
}

/**
 * The difficulty for a day. Day 1 is the Birthday (a Sunday) and is easy.
 * After that it ramps through the week: Monday and Tuesday easy, Wednesday and
 * Thursday medium, Friday and Saturday hard, Sunday medium.
 */
export function difficultyForDay(day: number): Difficulty {
  if (day === 1) return 'easy';
  // Day 1 is a Sunday, so (day - 1) mod 7 is the weekday with 0 = Sunday.
  const weekday = (((day - 1) % 7) + 7) % 7;
  return WEEKDAY_DIFFICULTY[weekday]!;
}

/** Sunday first, like Date.getDay(). */
export const WEEKDAY_DIFFICULTY: readonly Difficulty[] = ['medium', 'easy', 'easy', 'medium', 'medium', 'hard', 'hard'];

/** Name of each difficulty as shown to her. */
export const DIFFICULTY_NAMES: Readonly<Record<Difficulty, string>> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};
