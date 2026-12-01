// The word lists behind Blueberry's Word: which guesses are accepted, and which word each
// Daily Level uses.
import { DAILY_ANSWERS } from './answers';
import { GUESS_WORDS_PACKED } from './guesses';
import { WORD_LENGTH, normalizeWord, type WordLevel } from './rules';

let guessSet: Set<string> | null = null;

/** Every accepted guess, unpacked once on first use. */
export function guessWords(): ReadonlySet<string> {
  if (!guessSet) {
    guessSet = new Set<string>();
    for (let i = 0; i < GUESS_WORDS_PACKED.length; i += WORD_LENGTH) {
      guessSet.add(GUESS_WORDS_PACKED.slice(i, i + WORD_LENGTH));
    }
  }
  return guessSet;
}

/** Whether a word is one Blueberry knows (in the accepted-guess list). */
export function isGuessWord(word: string): boolean {
  return guessWords().has(normalizeWord(word));
}

/** How many Daily Levels have their own word before the list starts over. */
export const DAILY_WORD_COUNT = DAILY_ANSWERS.length;

/**
 * The word for a Daily Level day number (1 = the Birthday). After the last word the list
 * starts over from Day 1, so there is always a word. Days before 1 use Day 1's word.
 */
export function wordForDay(day: number): string {
  const index = Math.max(0, Math.floor(day) - 1) % DAILY_ANSWERS.length;
  return DAILY_ANSWERS[index];
}

/** The Level for a day number. */
export function wordLevelForDay(day: number): WordLevel {
  return { day: Math.max(1, Math.floor(day)), answer: wordForDay(day) };
}

/** Levels for days 1 to `days`, for a home screen that lists past Daily Levels. */
export function loadWordLevels(days: number): WordLevel[] {
  return Array.from({ length: Math.max(0, Math.floor(days)) }, (_, index) => wordLevelForDay(index + 1));
}
