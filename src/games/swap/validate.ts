// Checks for a Word Lattice puzzle. Only tests and the build script import this: it reads the
// common-word list, which must stay out of the game itself.
import { CELLS, PAR_SWAPS, minSwaps, sameLetters, transpose, wordsOf } from './rules';

export interface Puzzle {
  /** The right grid, 21 letters in reading order. */
  solution: string;
  /** The scrambled grid, the same letters. */
  start: string;
}

export interface SearchReport {
  /** Every arrangement of the letters into six common words, as grids. */
  grids: string[];
  /** Common words that fit inside the letters at all. */
  candidateWords: number;
  /** Pairs of across words that fit, and triples of across words that fit. */
  pairs: number;
  triples: number;
}

const A = 97;

/**
 * Finds EVERY way to lay these 21 letters into the lattice so that all six words are in `common`.
 *
 * Nothing is sampled or cut off: the search is exhaustive. It is kept small by one fact: a word
 * can only be used if it fits inside the 21 letters, and the three across words cover 15 tiles
 * with no overlap, so they must fit together too. For each fitting trio of across words, the
 * three down words are forced into a few candidates by the letters at the crossings (their 1st,
 * 3rd and 5th letters), and the other six letters have to be exactly what is left over.
 */
export function allLattices(letters: string, common: readonly string[]): SearchReport {
  const pool = new Int8Array(26);
  for (const ch of letters) pool[ch.charCodeAt(0) - A]++;

  const words: string[] = [];
  for (const word of new Set(common)) {
    if (word.length !== 5) continue;
    const need = new Int8Array(26);
    let fits = true;
    for (let i = 0; i < 5 && fits; i++) fits = ++need[word.charCodeAt(i) - A] <= pool[word.charCodeAt(i) - A];
    if (fits) words.push(word);
  }

  // Down words by their crossing letters.
  const byCrossing = new Map<string, string[]>();
  for (const word of words) {
    const key = word[0] + word[2] + word[4];
    const list = byCrossing.get(key);
    if (list) list.push(word);
    else byCrossing.set(key, [word]);
  }

  const grids: string[] = [];
  let pairs = 0;
  let triples = 0;
  const left = Int8Array.from(pool);

  function take(word: string, sign: 1 | -1): boolean {
    let ok = true;
    for (let i = 0; i < word.length; i++) {
      const k = word.charCodeAt(i) - A;
      left[k] -= sign;
      if (left[k] < 0) ok = false;
    }
    return ok;
  }

  for (const r0 of words) {
    const ok0 = take(r0, 1);
    if (ok0) {
      for (const r2 of words) {
        const ok2 = take(r2, 1);
        if (ok2) {
          pairs++;
          for (const r4 of words) {
            const ok4 = take(r4, 1);
            if (ok4) {
              triples++;
              searchColumns(r0, r2, r4);
            }
            take(r4, -1);
          }
        }
        take(r2, -1);
      }
    }
    take(r0, -1);
  }

  function searchColumns(r0: string, r2: string, r4: string): void {
    const options: string[][] = [];
    for (const j of [0, 2, 4]) options.push(byCrossing.get(r0[j] + r2[j] + r4[j]) ?? []);
    if (options.some((list) => list.length === 0)) return;
    // The six tiles that are in no across word are the 2nd and 4th letters of the down words.
    for (const c0 of options[0]) {
      if (!takeFree(c0, 1)) {
        takeFree(c0, -1);
        continue;
      }
      for (const c1 of options[1]) {
        if (!takeFree(c1, 1)) {
          takeFree(c1, -1);
          continue;
        }
        for (const c2 of options[2]) {
          if (takeFree(c2, 1)) grids.push(gridFrom([r0, r2, r4], [c0, c1, c2]));
          takeFree(c2, -1);
        }
        takeFree(c1, -1);
      }
      takeFree(c0, -1);
    }
  }

  function takeFree(word: string, sign: 1 | -1): boolean {
    let ok = true;
    for (const i of [1, 3]) {
      const k = word.charCodeAt(i) - A;
      left[k] -= sign;
      if (left[k] < 0) ok = false;
    }
    return ok;
  }

  return { grids, candidateWords: words.length, pairs, triples };
}

function gridFrom(rows: readonly string[], cols: readonly string[]): string {
  const out: string[] = [];
  for (const [r, c] of CELLS) {
    if (r % 2 === 0) out.push(rows[r / 2][c]);
    else out.push(cols[c / 2][r]);
  }
  return out.join('');
}

/**
 * Everyday words that are not on Blueberry's Word answer list (plurals, a few nouns), found by
 * searching every puzzle's letters against the full ENABLE list and reading what came back.
 * A puzzle whose letters also make six words from the answer list plus these has a second
 * fair answer, so the uniqueness check counts them as common too.
 */
export const MORE_COMMON: readonly string[] = [
  'argon', 'chars', 'clots', 'clout', 'crass', 'dealt', 'erect', 'erode', 'gland', 'groan',
  'groin', 'hutch', 'labor', 'ladle', 'lathe', 'latte', 'liter', 'loser', 'older', 'overt',
  'paces', 'posse', 'riled', 'scamp', 'scare', 'scars', 'shams', 'slats', 'sleet', 'spore',
  'stale', 'stars', 'tilts', 'types',
];

/**
 * The tiles that start right and show which way round the grid goes: the mirror image of the
 * solution has a different letter there. Only the intended grid counts, so every puzzle needs
 * at least one, or a player could set out to build the mirror and have no way to tell.
 */
export function mirrorClues(puzzle: Puzzle): number[] {
  const mirror = transpose(puzzle.solution);
  return CELLS.flatMap((_, i) =>
    puzzle.start[i] === puzzle.solution[i] && puzzle.solution[i] !== mirror[i] ? [i] : [],
  );
}

/** What is wrong with a puzzle; an empty list means it is good. `common` is the vetted common-word list. */
export function validatePuzzle(puzzle: Puzzle, common: readonly string[]): string[] {
  const problems: string[] = [];
  const { solution, start } = puzzle;
  if (!/^[a-z]{21}$/.test(solution) || !/^[a-z]{21}$/.test(start)) return ['grids must be 21 lower-case letters'];
  if (!sameLetters(solution, start)) return ['start and solution use different letters'];
  const set = new Set(common);
  const words = wordsOf(solution);
  for (const word of words) if (!set.has(word)) problems.push(`"${word}" is not a common word`);
  if (new Set(words).size !== words.length) problems.push('a word appears twice');
  if (start === solution) problems.push('start is already solved');
  const swaps = minSwaps(start, solution);
  if (swaps !== PAR_SWAPS) problems.push(`needs ${swaps} swaps, not ${PAR_SWAPS}`);
  if (wordsOf(start).some((word, n) => word === words[n])) problems.push('a word starts out right');
  if (mirrorClues(puzzle).length === 0) problems.push('no tile that starts right tells the grid from its mirror image');
  // Turning the whole grid over its diagonal always gives six words too, so that one other
  // arrangement is expected (and is the same one when the grid is its own mirror image).
  const expected = new Set([solution, transpose(solution)]);
  const { grids } = allLattices(solution, common);
  for (const grid of grids) {
    if (!expected.has(grid)) problems.push(`another arrangement works: ${wordsOf(grid).join(' ')}`);
  }
  for (const grid of expected) if (!grids.includes(grid)) problems.push('the solution was not found by the search');
  return problems;
}
