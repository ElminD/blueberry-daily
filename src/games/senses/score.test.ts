import { describe, expect, test } from 'vitest';
import { game } from './index';
import { score } from './score';

const detail = { scores: [90, 80, 70, 60, 50], facts: [27, 3, 4, 500, 48] };

describe('read', () => {
  test('accepts a real detail and gives back a copy', () => {
    const read = score.read(detail);
    expect(read).toEqual(detail);
    expect(read?.scores).not.toBe(detail.scores);
  });

  test('rejects anything damaged or impossible', () => {
    const bad: unknown[] = [
      null,
      undefined,
      7,
      'x',
      [],
      {},
      { scores: [1, 2, 3, 4], facts: [1, 2, 3, 4, 5] },
      { scores: [1, 2, 3, 4, 5, 6], facts: [1, 2, 3, 4, 5] },
      { scores: [1, 2, 3, 4, 5], facts: [1, 2, 3, 4] },
      { scores: [101, 0, 0, 0, 0], facts: [1, 2, 3, 4, 5] },
      { scores: [-1, 0, 0, 0, 0], facts: [1, 2, 3, 4, 5] },
      { scores: [50.5, 0, 0, 0, 0], facts: [1, 2, 3, 4, 5] },
      { scores: ['9', 0, 0, 0, 0], facts: [1, 2, 3, 4, 5] },
      { scores: [NaN, 0, 0, 0, 0], facts: [1, 2, 3, 4, 5] },
      { scores: [1, 2, 3, 4, 5], facts: [1, 2, 3, 4, Infinity] },
      { scores: [1, 2, 3, 4, 5], facts: [1, 2, 3, 4, -3] },
      { scores: [1, 2, 3, 4, 5] },
    ];
    for (const b of bad) expect(score.read(b)).toBeNull();
  });
});

describe('points', () => {
  test('is the average, from 0 to 100', () => {
    expect(score.points(detail)).toBe(70);
    expect(score.points({ scores: [0, 0, 0, 0, 0], facts: [0, 0, 0, 0, 0] })).toBe(0);
    expect(score.points({ scores: [100, 100, 100, 100, 100], facts: [0, 0, 0, 0, 0] })).toBe(100);
    expect(score.points({ scores: [100, 100, 100, 100, 99], facts: [0, 0, 0, 0, 0] })).toBe(100);
  });
});

describe('the game text', () => {
  test('label and share say only how it went', () => {
    expect(game.label(detail)).toBe('70 points');
    const lines = game.share(detail);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('Average 70');
    // Nothing from the facts (the count, the beat, the cut) is in the share.
    expect(lines.join(' ')).not.toMatch(/27|500|48/);
    expect([...lines[0]]).toHaveLength(5);
  });
});
