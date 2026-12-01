// Rules for Blueberry's Word: six guesses at a five-letter word. Pure functions only;
// nothing here reads the clock, storage or the screen. Words are lower-case a-z inside the
// engine; the screen shows them upper-case.
import type { ScoreBand } from '../game/score';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

/** How one letter of a guess compares with the answer. */
export type Mark = 'right' | 'elsewhere' | 'absent';

/** One Daily Level of Blueberry's Word. */
export interface WordLevel {
  /** The Daily Level day number (1 = the Birthday). */
  readonly day: number;
  /** The word to find, five lower-case letters. */
  readonly answer: string;
}

/** Everything about a Level in progress that needs remembering. Letters being typed are not part of it. */
export interface WordState {
  /** Accepted guesses so far, lower-case, oldest first. */
  readonly guesses: readonly string[];
  /** The position Blueberry revealed (0-4), or null if the hint is unused. */
  readonly hintPosition: number | null;
}

export type WordStatus = 'playing' | 'won' | 'lost';

/** How a finished Level went. */
export interface WordResult {
  readonly day: number;
  readonly answer: string;
  readonly solved: boolean;
  /** Guesses made, 1-6 (6 when not solved). */
  readonly guessesUsed: number;
  readonly hintUsed: boolean;
  readonly band: ScoreBand;
}

export const NEW_WORD_STATE: WordState = { guesses: [], hintPosition: null };

/** Lower-cases and trims a typed word. */
export function normalizeWord(word: string): string {
  return word.trim().toLowerCase();
}

/**
 * Marks each letter of a guess against the answer. Exact matches are found first; then each
 * other letter is "elsewhere" only while the answer still has an unmatched copy of it, left
 * to right, so repeated letters are never over-counted.
 */
export function scoreGuess(guess: string, answer: string): Mark[] {
  const g = normalizeWord(guess);
  const a = normalizeWord(answer);
  if (g.length !== a.length) throw new Error(`Guess "${guess}" and answer differ in length`);
  const marks: Mark[] = new Array(g.length).fill('absent');
  const remaining = new Map<string, number>();
  for (let i = 0; i < a.length; i++) {
    if (g[i] === a[i]) marks[i] = 'right';
    else remaining.set(a[i], (remaining.get(a[i]) ?? 0) + 1);
  }
  for (let i = 0; i < g.length; i++) {
    if (marks[i] === 'right') continue;
    const left = remaining.get(g[i]) ?? 0;
    if (left > 0) {
      marks[i] = 'elsewhere';
      remaining.set(g[i], left - 1);
    }
  }
  return marks;
}

export function statusOf(state: WordState, answer: string): WordStatus {
  const a = normalizeWord(answer);
  if (state.guesses.some((guess) => guess === a)) return 'won';
  if (state.guesses.length >= MAX_GUESSES) return 'lost';
  return 'playing';
}

export type GuessRejection = 'too-short' | 'not-a-word' | 'game-over';

export type GuessOutcome =
  | { readonly ok: true; readonly state: WordState; readonly marks: Mark[]; readonly status: WordStatus }
  | { readonly ok: false; readonly reason: GuessRejection };

/**
 * Tries a guess. A guess that is not five letters or not a known word is turned away and
 * uses up nothing; the caller shows a gentle message.
 */
export function submitGuess(
  state: WordState,
  answer: string,
  typed: string,
  isWord: (word: string) => boolean,
): GuessOutcome {
  if (statusOf(state, answer) !== 'playing') return { ok: false, reason: 'game-over' };
  const guess = normalizeWord(typed);
  if (!/^[a-z]+$/.test(guess) || guess.length !== WORD_LENGTH) return { ok: false, reason: 'too-short' };
  // The answer always counts as a word, so a gap in the guess list can never block a win.
  if (guess !== normalizeWord(answer) && !isWord(guess)) return { ok: false, reason: 'not-a-word' };
  const next: WordState = { ...state, guesses: [...state.guesses, guess] };
  return { ok: true, state: next, marks: scoreGuess(guess, answer), status: statusOf(next, answer) };
}

/** Positions some guess already has in the right spot. */
export function solvedPositions(state: WordState, answer: string): Set<number> {
  const a = normalizeWord(answer);
  const solved = new Set<number>();
  for (const guess of state.guesses) {
    for (let i = 0; i < a.length; i++) if (guess[i] === a[i]) solved.add(i);
  }
  return solved;
}

/** The position the hint would reveal now: the first one no guess has placed yet. Null if none. */
export function nextHintPosition(state: WordState, answer: string): number | null {
  const solved = solvedPositions(state, answer);
  for (let i = 0; i < WORD_LENGTH; i++) if (!solved.has(i)) return i;
  return null;
}

/** Whether Blueberry can still be asked: once per Level, only while playing, and only if a letter is left to show. */
export function canUseHint(state: WordState, answer: string): boolean {
  return state.hintPosition === null && statusOf(state, answer) === 'playing' && nextHintPosition(state, answer) !== null;
}

/** Asks Blueberry for a letter. Uses no guess. Returns the same state if the hint is not available. */
export function takeHint(state: WordState, answer: string): WordState {
  if (!canUseHint(state, answer)) return state;
  return { ...state, hintPosition: nextHintPosition(state, answer) };
}

const MARK_RANK: Readonly<Record<Mark, number>> = { absent: 0, elsewhere: 1, right: 2 };

/** The best mark each letter has had in any guess, for colouring the keyboard. */
export function letterMarks(state: WordState, answer: string): Map<string, Mark> {
  const best = new Map<string, Mark>();
  for (const guess of state.guesses) {
    scoreGuess(guess, answer).forEach((mark, i) => {
      const previous = best.get(guess[i]);
      if (previous === undefined || MARK_RANK[mark] > MARK_RANK[previous]) best.set(guess[i], mark);
    });
  }
  return best;
}

/** Guesses allowed for "great" (without the hint). */
export const GREAT_MAX_GUESSES = 3;

/** Blueberry's Score Reaction: great = solved in 3 or fewer without the hint, good = solved, low = not solved. */
export function bandFor(solved: boolean, guessesUsed: number, hintUsed: boolean): ScoreBand {
  if (!solved) return 'low';
  return guessesUsed <= GREAT_MAX_GUESSES && !hintUsed ? 'great' : 'good';
}

/** The result of a finished Level, or null while it is still being played. */
export function resultOf(level: WordLevel, state: WordState): WordResult | null {
  const status = statusOf(state, level.answer);
  if (status === 'playing') return null;
  const solved = status === 'won';
  const guessesUsed = state.guesses.length;
  const hintUsed = state.hintPosition !== null;
  return { day: level.day, answer: level.answer, solved, guessesUsed, hintUsed, band: bandFor(solved, guessesUsed, hintUsed) };
}
