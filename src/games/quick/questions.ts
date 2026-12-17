// The shape of the puzzle file, and picking a day's ten questions out of it.
import puzzles from './puzzles.json';

export interface QuickQuestion {
  /** Subject: history, science, geography, food, sports, music, film, books, nature, language, life, iowa, animals, fashion, tv. */
  t: string;
  /** How hard, from 1 (easy) to 5. Each day runs from low to high. */
  l: number;
  /** The question. */
  q: string;
  /** The four choices, in the order shown. */
  c: [string, string, string, string];
  /** Index in c of the right choice. */
  a: number;
  /** One short extra fact, shown after she answers. */
  f: string;
  /** Where to check it: addresses, kept in the file for whoever reviews the set. */
  s: string[];
}

export type QuickPuzzle = QuickQuestion[];

export const ALL_PUZZLES = puzzles as unknown as QuickPuzzle[];

/** The ten questions for puzzle n (1 is the first). Past the last one it starts over. */
export function puzzleFor(n: number): QuickPuzzle {
  const count = ALL_PUZZLES.length;
  const index = (((Math.floor(n) - 1) % count) + count) % count;
  return ALL_PUZZLES[index];
}
