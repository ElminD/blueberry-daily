// Display words for Blueberry's Word, kept together so they are easy to change.
import type { ScoreBand } from '../game/score';
import type { GuessRejection, Mark } from './rules';

export const GAME_NAME = "Blueberry's Word";

/** What each mark is called, read aloud by VoiceOver and shown in the little key under the grid. */
export const MARK_NAMES: Readonly<Record<Mark, string>> = {
  right: 'right spot',
  elsewhere: 'wrong spot',
  absent: 'not in the word',
};

/** The gentle line when a guess is turned away. */
export const REJECTION_LINES: Readonly<Record<Exclude<GuessRejection, 'game-over'>, string>> = {
  'too-short': 'Five letters, please',
  'not-a-word': "Not a word Blueberry knows",
};

export const HINT_BUTTON = 'Ask Blueberry';
export const HINT_USED_BUTTON = 'Hint used';

/** What Blueberry says when he gives his hint. Positions are 0-4 inside the engine. */
export function hintLine(position: number, letter: string): string {
  return `Blueberry whispers: letter ${position + 1} is ${letter.toUpperCase()}`;
}

/** The line under Blueberry's Score Reaction on the results. */
export const WORD_BAND_LINES: Readonly<Record<ScoreBand, string>> = {
  great: 'Wow! Blueberry is amazed.',
  good: 'You got it! Blueberry approves.',
  low: "A tricky one. Blueberry thinks tomorrow's is yours.",
};

export function guessesLine(solved: boolean, guessesUsed: number): string {
  if (!solved) return 'Not this time. All 6 guesses used.';
  return guessesUsed === 1 ? 'Solved in 1 guess!' : `Solved in ${guessesUsed} of 6 guesses`;
}

export function hintResultLine(hintUsed: boolean, solved: boolean): string {
  if (hintUsed) return "Blueberry's hint: used";
  return solved ? "Blueberry's hint: not needed" : "Blueberry's hint: not used";
}
