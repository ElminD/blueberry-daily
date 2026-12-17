import { describe, expect, test } from 'vitest';
import { DAILY_ANSWERS } from '../../word/answers';
import { game } from './index';
import { PAR_SWAPS, minSwaps, sameLetters, transpose, wordsOf } from './rules';
import { PUZZLES, puzzleFor } from './puzzles';
import { MORE_COMMON, allLattices, mirrorClues, validatePuzzle } from './validate';

// The answer list plus everyday words that are not on it (plurals and the like).
const common = [...new Set([...DAILY_ANSWERS, ...MORE_COMMON])];

describe('the puzzles', () => {
  test('the count in index.ts is the real count', () => {
    expect(game.puzzles).toBe(PUZZLES.length);
    expect(PUZZLES.length).toBeGreaterThanOrEqual(30);
  });

  test('every puzzle passes the checks: common words, exactly 10 swaps, one arrangement', () => {
    PUZZLES.forEach((puzzle, n) => {
      expect(validatePuzzle(puzzle, common), `puzzle ${n + 1}`).toEqual([]);
    });
  });

  test('no word is used twice in the set', () => {
    const all = PUZZLES.flatMap((p) => wordsOf(p.solution));
    expect(new Set(all).size).toBe(all.length);
  });

  test('each start is a re-arrangement of its solution, and it takes exactly 10 swaps', () => {
    for (const p of PUZZLES) {
      expect(sameLetters(p.start, p.solution)).toBe(true);
      expect(minSwaps(p.start, p.solution)).toBe(PAR_SWAPS);
    }
  });

  test('every puzzle starts with a right tile that rules out the mirror image', () => {
    for (const p of PUZZLES) expect(mirrorClues(p).length).toBeGreaterThan(0);
    // An earlier start for CLICK / AMAZE / TREND: its only right tile sat on the diagonal, where
    // the grid and its mirror agree, so nothing said which way round to build it.
    const onDiagonal = { solution: 'clickrmnamazefgatrend', start: 'gtarecmairnnkacflmdze' };
    expect(minSwaps(onDiagonal.start, onDiagonal.solution)).toBe(PAR_SWAPS);
    expect(mirrorClues(onDiagonal)).toEqual([]);
    expect(validatePuzzle(onDiagonal, common)).toContain('no tile that starts right tells the grid from its mirror image');
  });

  test('a second answer made of everyday words off the answer list is caught', () => {
    // GLADE ALONG DRAFT / GRAND AROMA EIGHT also makes GLAND AROMA EIGHT / GRADE ALONG DRAFT.
    const glade = { solution: 'gladerrialongnmhdraft', start: 'tdloreirmadrngahlnfag' };
    expect(validatePuzzle(glade, [...new Set(DAILY_ANSWERS)])).toEqual([]);
    expect(validatePuzzle(glade, common).some((p) => p.startsWith('another arrangement works'))).toBe(true);
  });

  test('puzzles past the end start over', () => {
    expect(puzzleFor(1)).toBe(PUZZLES[0]);
    expect(puzzleFor(PUZZLES.length + 1)).toBe(PUZZLES[0]);
    expect(puzzleFor(0)).toBe(PUZZLES[0]);
  });
});

describe('the search for other arrangements', () => {
  test('finds a solution and its mirror image, and nothing else, for every puzzle', () => {
    for (const p of PUZZLES) {
      const { grids } = allLattices(p.solution, common);
      expect(new Set(grids)).toEqual(new Set([p.solution, transpose(p.solution)]));
    }
  });

  test('agrees with trying every combination, on a short list of words', () => {
    for (const p of PUZZLES.slice(0, 4)) {
      const six = wordsOf(p.solution);
      // The six words plus others that fit inside the letters, 14 in all.
      const fitting = allLattices(p.solution, common);
      expect(fitting.candidateWords).toBeGreaterThan(14);
      const others = common.filter((w) => !six.includes(w));
      const list = [...new Set([...six, ...others.slice(0, 8)])];
      const fast = new Set(allLattices(p.solution, list).grids);
      expect(fast.size).toBeGreaterThan(0);
      expect(fast).toEqual(naive(p.solution, list));
    }
  });

  test('finds a different arrangement when one exists', () => {
    // Two top rows, abcde and adcbe, use the same letters and both fit the same down words.
    const a = 'abcde' + 'fgh' + 'ijklm' + 'nop' + 'qrstu';
    const b = 'adcbe' + 'fgh' + 'ijklm' + 'nop' + 'qrstu';
    const list = ['abcde', 'adcbe', 'ijklm', 'qrstu', 'afinq', 'cgkos', 'ehmpu'];
    const grids = allLattices(a, list).grids;
    // Each has a mirror image across the diagonal, so four in all.
    const expected = new Set([a, b, transpose(a), transpose(b)]);
    expect(new Set(grids)).toEqual(expected);
    expect(naive(a, list)).toEqual(expected);
  });
});

function naive(letters: string, words: readonly string[]): Set<string> {
  const target = [...letters].sort().join('');
  const out = new Set<string>();
  for (const r0 of words) for (const r2 of words) for (const r4 of words) {
    for (const c0 of words) {
      if (c0[0] !== r0[0] || c0[2] !== r2[0] || c0[4] !== r4[0]) continue;
      for (const c1 of words) {
        if (c1[0] !== r0[2] || c1[2] !== r2[2] || c1[4] !== r4[2]) continue;
        for (const c2 of words) {
          if (c2[0] !== r0[4] || c2[2] !== r2[4] || c2[4] !== r4[4]) continue;
          const grid = r0 + c0[1] + c1[1] + c2[1] + r2 + c0[3] + c1[3] + c2[3] + r4;
          if ([...grid].sort().join('') === target) out.add(grid);
        }
      }
    }
  }
  return out;
}
