// The order the four choices of each clue are shown in. It is worked out from the
// day alone, so it is the same every time the Level is opened (and after a
// resume), and it does not depend on the order the choices are written in the
// file. Within a Level the correct choice lands in each of the four positions
// two or three times across the ten clues, so position is never a tell.
import { CHOICES_PER_CLUE } from './types';

/** Board clues are numbered column * 3 + row (0 to 8); the final clue is 9. */
export const FINAL_CLUE_NUMBER = 9;
const CLUES_PER_LEVEL = 10;

/** A small seeded random number generator (mulberry32). Returns floats in [0, 1). */
function generator(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A 32-bit FNV-1a hash of a string. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Where the correct choice is shown for each of the Level's ten clues. */
export function correctPositions(day: number): number[] {
  const random = generator(hash(`blueberry-show:${day}:positions`));
  const extras = shuffle([0, 1, 2, 3], random).slice(0, CLUES_PER_LEVEL - 2 * CHOICES_PER_CLUE);
  return shuffle([0, 1, 2, 3, 0, 1, 2, 3, ...extras], random);
}

/**
 * The display order for one clue: the indices into its `choices` array, in the
 * order they are shown. `answer` is the index of the correct choice.
 */
export function choiceOrder(day: number, clueNumber: number, answer: number): number[] {
  const position = correctPositions(day)[clueNumber] ?? 0;
  const random = generator(hash(`blueberry-show:${day}:clue:${clueNumber}`));
  const others = shuffle(
    [0, 1, 2, 3].filter((index) => index !== answer),
    random,
  );
  others.splice(position, 0, answer);
  return others;
}
