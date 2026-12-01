// The rules of The Blueberry Show as a pure reducer. The state is small plain
// data (what she picked, not the Level), so it can be saved with
// JSON.stringify after every answer and restored mid-Level. Scores are always
// worked out from the Level and the picks, never stored.
import type { Category } from '../levels/types';
import { answerIndex, type ShowLevel } from './types';

/**
 * - `intro`: Blueberry welcomes her.
 * - `board`: she picks any unplayed clue.
 * - `clue`: a board clue is open, waiting for her choice.
 * - `reveal`: her choice is locked in and the correct one is shown.
 * - `wager`: all nine are played; the final Category is shown and she picks a wager.
 * - `final`: the final clue is open.
 * - `final-reveal`: the final answer is shown.
 * - `finished`: the results.
 */
export type ShowPhase = 'intro' | 'board' | 'clue' | 'reveal' | 'wager' | 'final' | 'final-reveal' | 'finished';

export interface ShowState {
  day: number;
  phase: ShowPhase;
  /** The open board clue in `clue` and `reveal`, as a clue key ("column-row"). */
  current: string | null;
  /** The choice she picked for each played board clue, as an index into that clue's `choices`. */
  picks: Record<string, number>;
  /** Her wager, once picked. */
  wager: number | null;
  /** Her choice on the final clue, as an index into its `choices`. */
  finalPick: number | null;
}

export type ShowEvent =
  | { type: 'start' }
  | { type: 'open'; column: number; row: number }
  /** `choice` is an index into the clue's `choices` as written in the Level. */
  | { type: 'answer'; choice: number }
  | { type: 'next' }
  | { type: 'wager'; amount: number };

/** Below this score she may still wager up to this much, so the final always matters. */
export const MIN_WAGER_CAP = 300;

/** The key of a board clue in `picks`. */
export function clueKey(column: number, row: number): string {
  return `${column}-${row}`;
}

export function parseClueKey(key: string): { column: number; row: number } | null {
  const match = /^(\d)-(\d)$/.exec(key);
  return match ? { column: Number(match[1]), row: Number(match[2]) } : null;
}

export function startShow(level: ShowLevel): ShowState {
  return { day: level.day, phase: 'intro', current: null, picks: {}, wager: null, finalPick: null };
}

/** The board clue for a key, or undefined. */
export function clueAt(level: ShowLevel, key: string) {
  const ref = parseClueKey(key);
  return ref ? level.categories[ref.column]?.clues[ref.row] : undefined;
}

export function isCorrectPick(level: ShowLevel, key: string, pick: number): boolean {
  const clue = clueAt(level, key);
  return clue !== undefined && answerIndex(clue) === pick;
}

/** Points from the board alone. */
export function boardScore(level: ShowLevel, state: ShowState): number {
  let total = 0;
  for (const [key, pick] of Object.entries(state.picks)) {
    const clue = clueAt(level, key);
    if (clue && answerIndex(clue) === pick) total += clue.value;
  }
  return total;
}

export function finalCorrect(level: ShowLevel, state: ShowState): boolean | null {
  return state.finalPick === null ? null : state.finalPick === answerIndex(level.final);
}

/** Her score right now: the board, plus or minus the wager once the final is answered. Never below 0. */
export function currentScore(level: ShowLevel, state: ShowState): number {
  const board = boardScore(level, state);
  const correct = finalCorrect(level, state);
  if (correct === null || state.wager === null) return board;
  return correct ? board + state.wager : Math.max(0, board - state.wager);
}

/** The most she may wager: her board score, or MIN_WAGER_CAP if that is less. */
export function maxWager(boardPoints: number): number {
  return Math.max(boardPoints, MIN_WAGER_CAP);
}

/**
 * The wager buttons: nothing, about a third, about two thirds, and everything,
 * rounded to the nearest 100 and without repeats. 300 gives 0, 100, 200, 300.
 */
export function wagerPresets(max: number): number[] {
  const round = (n: number) => Math.round(n / 100) * 100;
  const presets = [0, round(max / 3), round((2 * max) / 3), max].filter((n) => n >= 0 && n <= max);
  return [...new Set(presets)].sort((a, b) => a - b);
}

/** The most a board can score. */
export function boardMax(level: ShowLevel): number {
  return level.categories.reduce((sum, column) => sum + column.clues.reduce((s, clue) => s + clue.value, 0), 0);
}

/** The most a Level can score: a perfect board, then wagering it all and winning. */
export function maxPossible(level: ShowLevel): number {
  return 2 * boardMax(level);
}

export function boardKeys(level: ShowLevel): string[] {
  return level.categories.flatMap((column, c) => column.clues.map((_, r) => clueKey(c, r)));
}

export function allBoardPlayed(level: ShowLevel, state: ShowState): boolean {
  return boardKeys(level).every((key) => key in state.picks);
}

/** Applies one event. An event that does not fit the current phase changes nothing. */
export function reduceShow(level: ShowLevel, state: ShowState, event: ShowEvent): ShowState {
  switch (event.type) {
    case 'start':
      return state.phase === 'intro' ? { ...state, phase: 'board' } : state;

    case 'open': {
      if (state.phase !== 'board') return state;
      const key = clueKey(event.column, event.row);
      if (!clueAt(level, key) || key in state.picks) return state;
      return { ...state, phase: 'clue', current: key };
    }

    case 'answer': {
      const valid = (choices: readonly string[]) =>
        Number.isInteger(event.choice) && event.choice >= 0 && event.choice < choices.length;
      if (state.phase === 'clue' && state.current !== null) {
        const clue = clueAt(level, state.current);
        if (!clue || !valid(clue.choices)) return state;
        return { ...state, phase: 'reveal', picks: { ...state.picks, [state.current]: event.choice } };
      }
      if (state.phase === 'final' && valid(level.final.choices)) {
        return { ...state, phase: 'final-reveal', finalPick: event.choice };
      }
      return state;
    }

    case 'next':
      if (state.phase === 'reveal') {
        return { ...state, phase: allBoardPlayed(level, state) ? 'wager' : 'board', current: null };
      }
      if (state.phase === 'final-reveal') return { ...state, phase: 'finished' };
      return state;

    case 'wager': {
      if (state.phase !== 'wager') return state;
      const max = maxWager(boardScore(level, state));
      if (!Number.isInteger(event.amount) || event.amount < 0 || event.amount > max) return state;
      return { ...state, phase: 'final', wager: event.amount };
    }
  }
}

/** How well a finished Level went, for Blueberry's Score Reaction. */
export type ShowBand = 'low' | 'good' | 'great';

/** Final score as a share of a perfect board, at or above which the band is "good" or "great". */
export const GOOD_SHARE = 1 / 3;
export const GREAT_SHARE = 2 / 3;

export function showBand(score: number, perfectBoard: number): ShowBand {
  if (perfectBoard <= 0) return 'low';
  const share = score / perfectBoard;
  if (share >= GREAT_SHARE) return 'great';
  if (share >= GOOD_SHARE) return 'good';
  return 'low';
}

export interface ShowClueOutcome {
  column: number;
  row: number;
  category: Category;
  value: number;
  /** Index into the clue's `choices` she picked, and the correct one. */
  picked: number;
  answer: number;
  correct: boolean;
}

export interface ShowResult {
  day: number;
  /** Her final score. */
  score: number;
  /** Points from the nine board clues. */
  boardScore: number;
  /** A perfect board (1800 for a standard Level). */
  boardMax: number;
  /** A perfect board doubled by an all-in final (3600 for a standard Level). */
  maxPossible: number;
  band: ShowBand;
  /** Board clues answered right, out of nine. */
  correctCount: number;
  /** One outcome per board clue, column by column, top to bottom. */
  clues: ShowClueOutcome[];
  final: { category: Category; wager: number; picked: number; answer: number; correct: boolean };
}

/** The result of a finished Level, or null if it is not finished. */
export function showResult(level: ShowLevel, state: ShowState): ShowResult | null {
  if (state.phase !== 'finished' || state.finalPick === null || state.wager === null) return null;
  const clues: ShowClueOutcome[] = [];
  level.categories.forEach((column, c) =>
    column.clues.forEach((clue, r) => {
      const picked = state.picks[clueKey(c, r)] ?? -1;
      const answer = answerIndex(clue);
      clues.push({ column: c, row: r, category: column.category, value: clue.value, picked, answer, correct: picked === answer });
    }),
  );
  const score = currentScore(level, state);
  const perfect = boardMax(level);
  const finalAnswer = answerIndex(level.final);
  return {
    day: level.day,
    score,
    boardScore: boardScore(level, state),
    boardMax: perfect,
    maxPossible: maxPossible(level),
    band: showBand(score, perfect),
    correctCount: clues.filter((clue) => clue.correct).length,
    clues,
    final: {
      category: level.final.category,
      wager: state.wager,
      picked: state.finalPick,
      answer: finalAnswer,
      correct: state.finalPick === finalAnswer,
    },
  };
}

