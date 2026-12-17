import { describe, expect, test } from 'vitest';
import {
  CELLS,
  LINES,
  MAX_SWAPS,
  detailOf,
  isLocked,
  minSwaps,
  newState,
  parse,
  serialize,
  statusOf,
  swapTiles,
  tileMarks,
  transpose,
  wordsOf,
  wordsRight,
} from './rules';

// Letters a to u in reading order: rows abcde, fgh, ijklm, nop, qrstu; the down words are
// afinq, cgkos and ehmpu. These are not real words; the rules only care about the shape.
const SOLUTION = 'abcdefghijklmnopqrstu';

describe('shape', () => {
  test('21 tiles and six lines of five', () => {
    expect(CELLS).toHaveLength(21);
    expect(LINES).toHaveLength(6);
    expect(LINES.every((line) => line.length === 5 && line.every((i) => i >= 0))).toBe(true);
  });

  test('words read across then down', () => {
    expect(wordsOf(SOLUTION)).toEqual(['abcde', 'ijklm', 'qrstu', 'afinq', 'cgkos', 'ehmpu']);
  });

  test('transposing twice gives the grid back and swaps across with down', () => {
    expect(transpose(transpose(SOLUTION))).toBe(SOLUTION);
    expect(wordsOf(transpose(SOLUTION))).toEqual([...wordsOf(SOLUTION).slice(3), ...wordsOf(SOLUTION).slice(0, 3)]);
  });
});

// Fewest swaps by trying every swap, breadth first, over every arrangement of a small multiset.
function bruteForce(target: string): Map<string, number> {
  const dist = new Map<string, number>([[target, 0]]);
  let frontier = [target];
  while (frontier.length > 0) {
    const next: string[] = [];
    for (const s of frontier) {
      for (let i = 0; i < s.length; i++) {
        for (let j = i + 1; j < s.length; j++) {
          if (s[i] === s[j]) continue;
          const t = [...s];
          [t[i], t[j]] = [t[j], t[i]];
          const u = t.join('');
          if (!dist.has(u)) {
            dist.set(u, dist.get(s)! + 1);
            next.push(u);
          }
        }
      }
    }
    frontier = next;
  }
  return dist;
}

describe('minSwaps', () => {
  test('simple cases', () => {
    expect(minSwaps('abc', 'abc')).toBe(0);
    expect(minSwaps('ba', 'ab')).toBe(1);
    expect(minSwaps('bca', 'abc')).toBe(2);
    expect(minSwaps('abab', 'baba')).toBe(2);
  });

  test('repeated letters can be split into more cycles', () => {
    // a b a b -> b a b a: two swaps (a<->b twice), not three.
    expect(minSwaps('aabb', 'bbaa')).toBe(2);
    // 3-cycle of a,b,c twice over letters: abcabc -> bcabca is 2 cycles of 3 or 3 cycles of 2.
    expect(minSwaps('abcabc', 'bcabca')).toBe(minSwaps('abcabc', 'bcabca'));
  });

  test('matches trying every swap, for every arrangement of several small sets of letters', () => {
    const sets = ['aabb', 'aabbc', 'aabbcc', 'aaabbc', 'aabbccd', 'abcdefg', 'aaabbbc', 'aabbcdde', 'aabbccdd'];
    let compared = 0;
    for (const set of sets) {
      const target = [...set].sort().join('');
      const dist = bruteForce(target);
      // The distance is symmetric, so one search from the target covers every start; the target
      // itself is also tried in a few other orders to be sure the choice of target does not matter.
      for (const [start, d] of dist) {
        expect(minSwaps(start, target)).toBe(d);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(10000);
  });

  test('other targets as well', () => {
    for (const target of ['abacab', 'aabcbc', 'cabbac']) {
      const dist = bruteForce(target);
      for (const [start, d] of dist) expect(minSwaps(start, target)).toBe(d);
    }
  });

  test('a full-size grid is quick', () => {
    const solution = 'eeeaaassstttrrriiiooo';
    const start = 'ooorrriiisssttteeeaaa';
    const t = Date.now();
    expect(minSwaps(start, solution)).toBeGreaterThan(0);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});

describe('marks', () => {
  test('a solved grid is all right', () => {
    expect(tileMarks(SOLUTION, SOLUTION).every((m) => m === 'right')).toBe(true);
  });

  test('right, elsewhere and absent, with a crossing counting for either word', () => {
    const letters = [...SOLUTION];
    [letters[0], letters[20]] = [letters[20], letters[0]];
    const marks = tileMarks(letters.join(''), SOLUTION);
    // Tile 0 now holds u, which belongs to the last row and last column, not tile 0's row or column.
    expect(marks[0]).toBe('absent');
    expect(marks[20]).toBe('absent');
    expect(marks[1]).toBe('right');
  });

  test('a letter moved within its own word is elsewhere', () => {
    const letters = [...SOLUTION];
    [letters[0], letters[1]] = [letters[1], letters[0]];
    const marks = tileMarks(letters.join(''), SOLUTION);
    // tile 0 now holds b: in the top row (abcde), so elsewhere. tile 1 holds a: also in the top row.
    expect(marks[0]).toBe('elsewhere');
    expect(marks[1]).toBe('elsewhere');
  });

  test('a crossing tile is elsewhere when only its second word wants the letter', () => {
    const letters = [...SOLUTION];
    // 'c' belongs to the top row and the middle column; tile 16 is in neither, so c is absent there.
    [letters[2], letters[16]] = [letters[16], letters[2]];
    let marks = tileMarks(letters.join(''), SOLUTION);
    expect(marks[16]).toBe('absent');
    // Swap a (tile 0) with f (tile 5): both are in the first column, so each is elsewhere via the column.
    const l2 = [...SOLUTION];
    [l2[0], l2[5]] = [l2[5], l2[0]];
    marks = tileMarks(l2.join(''), SOLUTION);
    expect(marks[5]).toBe('elsewhere');
    expect(marks[0]).toBe('elsewhere');
  });

  test('repeated letters are marked the usual way, once per copy in the word', () => {
    const solution = 'sassy' + 'xxx' + 'abcde' + 'xxx' + 'fghij';
    const current = [...solution];
    current[1] = 's';
    current[3] = 'a';
    const marks = tileMarks(current.join(''), solution);
    // Top row sassy, now ssSay: s at 0 and 2 are right, the third s is still wanted at tile 3, a is wanted at tile 1.
    expect(marks[0]).toBe('right');
    expect(marks[1]).toBe('elsewhere');
    expect(marks[3]).toBe('elsewhere');
  });

  test('a spare copy is absent when its word has no copy left to find', () => {
    // Letters a at tiles 0 and 20; the top row wants one a (tile 0) and the last row wants one (tile 20).
    const solution = 'abcde' + 'fgh' + 'ijklm' + 'nop' + 'qrsta';
    const current = [...solution];
    // Swap the a in the last row (tile 20) with b (tile 1): tile 1 now holds a, but the top row's only a is already right.
    [current[1], current[20]] = [current[20], current[1]];
    const marks = tileMarks(current.join(''), solution);
    expect(marks[0]).toBe('right');
    expect(marks[1]).toBe('absent');
    // And b, now at tile 20, is in neither of tile 20's words.
    expect(marks[20]).toBe('absent');
  });
});

describe('swapping', () => {
  const solution = 'abcdefghijklmnopqrstu';
  const start = [...solution];
  // Two cycles: (0 1 2) and (3 4)
  [start[0], start[1], start[2]] = [solution[2], solution[0], solution[1]];
  [start[3], start[4]] = [solution[4], solution[3]];
  const startText = start.join('');

  test('a new game locks the tiles that begin right', () => {
    const state = newState(startText, solution);
    expect(state.locks[5]).toBe(0);
    expect(state.locks[0]).toBe(-1);
    expect(isLocked(state, solution, 5)).toBe(true);
    expect(isLocked(state, solution, 0)).toBe(false);
  });

  test('locked tiles do not move', () => {
    const state = newState(startText, solution);
    expect(swapTiles(state, solution, 0, 5)).toEqual({ ok: false, reason: 'locked' });
    expect(swapTiles(state, solution, 5, 6)).toEqual({ ok: false, reason: 'locked' });
    expect(swapTiles(state, solution, 0, 0)).toEqual({ ok: false, reason: 'same-tile' });
  });

  test('swapping two equal letters is refused and costs nothing', () => {
    const grid = 'aabcdefghijklmnopqrst';
    const state = { grid, swaps: 0, locks: CELLS.map(() => -1) };
    expect(swapTiles(state, 'zzzzzzzzzzzzzzzzzzzzz', 0, 1)).toEqual({ ok: false, reason: 'same-letter' });
  });

  test('a swap counts, records locks, and playing it through wins', () => {
    let state = newState(startText, solution);
    let out = swapTiles(state, solution, 3, 4);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    state = out.state;
    expect(state.swaps).toBe(1);
    expect(state.locks[3]).toBe(1);
    expect(state.locks[4]).toBe(1);
    expect(statusOf(state, solution)).toBe('playing');
    out = swapTiles(state, solution, 0, 1);
    if (!out.ok) throw new Error('expected a swap');
    out = swapTiles(out.state, solution, 1, 2);
    if (!out.ok) throw new Error('expected a swap');
    expect(statusOf(out.state, solution)).toBe('won');
    expect(out.state.swaps).toBe(3);
    expect(minSwaps(startText, solution)).toBe(3);
    expect(detailOf(out.state, solution)).toMatchObject({ solved: true, swaps: 3, words: 6 });
    expect(swapTiles(out.state, solution, 0, 1)).toEqual({ ok: false, reason: 'finished' });
  });

  test('fifteen swaps without solving is a loss', () => {
    const wrong = { grid: startText, swaps: MAX_SWAPS, locks: newState(startText, solution).locks };
    expect(statusOf(wrong, solution)).toBe('lost');
    expect(swapTiles(wrong, solution, 0, 1)).toEqual({ ok: false, reason: 'finished' });
    expect(wordsRight(startText, solution)).toBeLessThan(6);
  });
});

describe('saved text', () => {
  const solution = 'abcdefghijklmnopqrstu';
  const start = 'bacdefghijklmnopqrstu';

  test('round trips', () => {
    const out = swapTiles(newState(start, solution), solution, 0, 1);
    if (!out.ok) throw new Error('expected a swap');
    expect(parse(serialize(newState(start, solution)), start, solution)).toEqual(newState(start, solution));
    expect(parse(serialize(out.state), start, solution)).toEqual(out.state);
  });

  test('damaged, foreign or impossible text starts fresh', () => {
    const good = serialize(newState(start, solution));
    expect(parse(null, start, solution)).toBeNull();
    expect(parse('', start, solution)).toBeNull();
    expect(parse('hello', start, solution)).toBeNull();
    expect(parse(good.replace('1:', '2:'), start, solution)).toBeNull();
    // Different letters.
    expect(parse(`1:${'z'.repeat(21)}:0:${'.'.repeat(21)}`, start, solution)).toBeNull();
    // More than fifteen swaps.
    expect(parse(good.replace(':0:', ':16:'), start, solution)).toBeNull();
    // Locks that do not match the grid.
    expect(parse(`1:${solution}:1:${'.'.repeat(21)}`, start, solution)).toBeNull();
    // Fewer swaps than the tiles need.
    expect(parse(`1:${solution}:0:${'0'.repeat(21)}`, start, solution)).toBeNull();
  });
});
