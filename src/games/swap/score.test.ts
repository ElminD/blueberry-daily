import { describe, expect, test } from 'vitest';
import { game } from './index';
import { MAX_SWAPS, tileAt } from './rules';
import { score } from './score';

const won = (swaps: number) => ({ solved: true, swaps, words: 6, locks: Array.from({ length: 21 }, (_, i) => (i % 4 === 0 ? 0 : Math.min(swaps, 1 + (i % swaps)))) });
const lost = (words: number) => ({ solved: false, swaps: 15, words, locks: Array.from({ length: 21 }, (_, i) => (i < 5 * words ? 3 : -1)) });

describe('read', () => {
  test('accepts real results and gives back plain data', () => {
    expect(score.read(won(10))).toEqual(won(10));
    expect(score.read(won(15))).toEqual(won(15));
    expect(score.read(lost(0))).toEqual(lost(0));
    expect(score.read(lost(2))).toEqual(lost(2));
    expect(score.read(JSON.parse(JSON.stringify(won(12))))).toEqual(won(12));
  });

  test('turns down anything damaged or impossible', () => {
    for (const bad of [
      null,
      undefined,
      'won',
      42,
      [],
      {},
      { ...won(10), solved: 'yes' },
      won(9), // fewer swaps than any puzzle needs
      won(16),
      { ...won(12), swaps: 12.5 },
      { ...won(12), words: 5 },
      { ...won(12), locks: [1, 2, 3] },
      { ...won(12), locks: won(12).locks.map((n, i) => (i === 3 ? -1 : n)) }, // a won game with a wrong tile
      { ...won(12), locks: won(12).locks.map((n, i) => (i === 3 ? 13 : n)) }, // locked after the last swap
      { ...lost(2), swaps: 14 }, // a loss is only called at 15 swaps
      { ...lost(2), words: 6 },
      { ...lost(2), words: -1 },
      { ...lost(4), locks: Array.from({ length: 21 }, (_, i) => (i < 3 ? 3 : -1)) }, // four words in three tiles
      { ...lost(2), locks: Array.from({ length: 21 }, () => 3) }, // lost with nothing wrong
    ]) {
      expect(score.read(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe('points', () => {
  test('50 for solving and 10 for each swap left over, up to 100', () => {
    expect(score.points(won(10))).toBe(100);
    expect(score.points(won(11))).toBe(90);
    expect(score.points(won(12))).toBe(80);
    expect(score.points(won(15))).toBe(50);
  });

  test('a loss is 5 for each right word', () => {
    expect(score.points(lost(0))).toBe(0);
    expect(score.points(lost(1))).toBe(5);
    expect(score.points(lost(5))).toBe(25);
  });

  test('fewer than 10 swaps would still stay under 100', () => {
    expect(score.points(won(8))).toBe(100);
  });
});

describe('label and share', () => {
  test('labels', () => {
    expect(game.label(won(11))).toBe('Solved in 11 swaps');
    expect(game.label(lost(3))).toBe('3 of 6 words');
  });

  test('the share is swaps and a lattice of squares, with holes, and never a letter', () => {
    const lines = game.share(won(12));
    expect(lines[0]).toBe('3 swaps left over');
    expect(lines).toHaveLength(6);
    for (const row of lines.slice(1)) expect([...row]).toHaveLength(5);
    expect(lines.slice(1).join('')).not.toMatch(/[a-zA-Z0-9]/);
    // The holes are white squares, in the right places.
    expect([...lines[2]][1]).toBe('⬜');
    expect([...lines[2]][3]).toBe('⬜');
    expect([...lines[1]][1]).not.toBe('⬜');
    expect(tileAt(1, 1)).toBe(-1);
  });

  test('a loss shows the tiles that never went right as black squares', () => {
    const lines = game.share(lost(1));
    expect(lines[0]).toBe('Out of swaps, 1 of 6 words');
    expect(lines.slice(1).join('')).toContain('⬛');
    expect(MAX_SWAPS).toBe(15);
  });
});
