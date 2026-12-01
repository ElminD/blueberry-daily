// The Level format for The Blueberry Show: a board of 3 Categories with 3 clues
// each (worth 100, 200 and 300), then one final clue with a wager.
import type { Category } from '../levels/types';

/** Point values of the three clues in each board column, top to bottom. */
export const CLUE_VALUES = [100, 200, 300] as const;
export type ClueValue = (typeof CLUE_VALUES)[number];

export const COLUMNS_PER_LEVEL = 3;
export const CHOICES_PER_CLUE = 4;

/** One multiple-choice clue. */
export interface ShowClue {
  value: ClueValue;
  /** The clue as shown to the Recipient. */
  text: string;
  /** Exactly four choices, in any order: the screen shuffles them. */
  choices: string[];
  /** The correct choice: its index in `choices`, or the choice text itself. */
  answer: number | string;
  /** A short line from Blueberry shown after the answer is revealed. */
  note?: string;
}

/** One board column: a Category with a playful heading and three clues. */
export interface ShowColumn {
  category: Category;
  /** The board heading, e.g. "Counter Crimes". */
  title: string;
  clues: ShowClue[];
}

/** The final clue, played with a wager. */
export interface ShowFinal {
  category: Category;
  title: string;
  text: string;
  choices: string[];
  answer: number | string;
  note?: string;
}

export interface ShowLevel {
  /** Day number of the Daily Level; day 1 is the Birthday, 2026-12-06. */
  day: number;
  categories: ShowColumn[];
  final: ShowFinal;
}

/** Index of the correct choice. Assumes the Level is valid. */
export function answerIndex(clue: Pick<ShowClue, 'choices' | 'answer'>): number {
  return typeof clue.answer === 'number' ? clue.answer : clue.choices.indexOf(clue.answer);
}
