// How a finished Level turns into leaderboard points, and how a streak is counted. Shared by the
// server (which is the only one that decides points) and the tests. Every Game is worth up to 100
// points a day, so no Game outweighs another.
import type { Progress } from '../daily/progress';
import { GAME_SCORES } from '../games/scores';

/** The first five Games. The ones in src/games/ go by their own ids. */
export type CoreGame = 'rare' | 'sudoku' | 'word' | 'map' | 'show';

export const MAX_GAME_POINTS = 100;

/** One finished Level, ready to store: the Game's own result plus its points. */
export interface ScoredResult {
  game: string;
  day: number;
  points: number;
  completedAt: string;
  result: unknown;
}

const clamp = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.min(MAX_GAME_POINTS, Math.round(value))) : 0);
const share = (score: number, max: number) => (max > 0 ? clamp((score / max) * MAX_GAME_POINTS) : 0);

/** Minutes: a solve at or under `fast` is worth 100, sliding to SUDOKU_FLOOR at `slow`. A solve is always worth that. */
const SUDOKU_PACE = {
  easy: { fast: 4, slow: 20 },
  medium: { fast: 6, slow: 30 },
  hard: { fast: 9, slow: 45 },
} as const;
const SUDOKU_FLOOR = 40;

export function sudokuPoints(elapsedMs: number, difficulty: keyof typeof SUDOKU_PACE): number {
  const { fast, slow } = SUDOKU_PACE[difficulty];
  const late = Math.max(0, Math.min(1, (elapsedMs / 60_000 - fast) / (slow - fast)));
  return clamp(MAX_GAME_POINTS - late * (MAX_GAME_POINTS - SUDOKU_FLOOR));
}

/** 100 for one guess, 12 less for each one after it, 10 less for the hint. Nothing for a miss. */
export function wordPoints(solved: boolean, guessesUsed: number, hintUsed: boolean): number {
  return solved ? clamp(MAX_GAME_POINTS - (guessesUsed - 1) * 12 - (hintUsed ? 10 : 0)) : 0;
}

/** Every finished Level in a record, with its points. */
export function scoredResults(progress: Progress): ScoredResult[] {
  const out: ScoredResult[] = [];
  const add = <R extends { completedAt: string }>(game: string, results: Record<string, R>, points: (result: R) => number) => {
    for (const [day, result] of Object.entries(results)) {
      out.push({ game, day: Number(day), points: points(result), completedAt: result.completedAt, result });
    }
  };
  add('rare', progress.rareAnswers.results, (r) => share(r.total, r.max));
  add('sudoku', progress.sudoku.results, (r) => sudokuPoints(r.elapsedMs, r.difficulty));
  add('word', progress.word.results, (r) => wordPoints(r.solved, r.guessesUsed, r.hintUsed));
  add('map', progress.map.results, (r) => share(r.total, r.max));
  add('show', progress.show.results, (r) => share(r.score, r.maxPossible));
  for (const { id, read, points } of GAME_SCORES) {
    add(id, progress.games[id]?.results ?? {}, (r) => {
      const detail = read(r.detail);
      return detail === null ? 0 : clamp(points(detail));
    });
  }
  return out;
}

export interface Streaks {
  /** Days in a row up to today, or up to yesterday while today is still open. */
  current: number;
  best: number;
}

export function streaksOf(days: Iterable<number>, today: number): Streaks {
  const done = new Set(days);
  let best = 0;
  for (const day of done) {
    if (done.has(day - 1)) continue;
    let length = 1;
    while (done.has(day + length)) length += 1;
    best = Math.max(best, length);
  }
  let day = done.has(today) ? today : today - 1;
  let current = 0;
  while (done.has(day)) {
    current += 1;
    day -= 1;
  }
  return { current, best };
}
