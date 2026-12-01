/** The fixed list of Category ids a Prompt can be drawn from. */
export const CATEGORIES = [
  'fashion',
  'pop-culture',
  'reality-tv',
  'animals',
  'game-show',
  'internet',
  'blueberry',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Rarity tier of an accepted answer: 1 is the most obvious, 4 the rarest. */
export type Rarity = 1 | 2 | 3 | 4;

export const RARITIES: readonly Rarity[] = [1, 2, 3, 4];

/** Points scored for an answer of each Rarity tier. */
export const RARITY_POINTS: Readonly<Record<Rarity, number>> = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
};

/** One accepted answer in an Answer Bank. */
export interface AnswerBankEntry {
  /** Canonical display form of the answer. */
  answer: string;
  /** Other accepted spellings or names for the same answer. */
  aliases?: string[];
  rarity: Rarity;
}

export type AnswerBank = AnswerBankEntry[];

export interface Prompt {
  category: Category;
  /** The text shown to the Recipient, e.g. "A snack Blueberry would steal". */
  text: string;
  answerBank: AnswerBank;
}

export interface Level {
  /** Day number of the Daily Level; day 1 is the Birthday, 2026-12-06. */
  day: number;
  prompts: Prompt[];
}
