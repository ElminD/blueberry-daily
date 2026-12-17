import { describe, expect, it } from 'vitest';
import { score } from './score';
import { game } from './index';

const d = (seconds: number, checks = 0, shown = false) => ({ seconds, checks, shown });

describe('points', () => {
  it('is 100 up to a minute', () => {
    expect(score.points(d(20))).toBe(100);
    expect(score.points(d(60))).toBe(100);
  });
  it('loses 1 for each 4 seconds after that, to 40', () => {
    expect(score.points(d(63))).toBe(100);
    expect(score.points(d(64))).toBe(99);
    expect(score.points(d(120))).toBe(85);
    expect(score.points(d(300))).toBe(40);
    expect(score.points(d(5000))).toBe(40);
  });
  it('loses 10 for each Check, to 20', () => {
    expect(score.points(d(30, 1))).toBe(90);
    expect(score.points(d(30, 3))).toBe(70);
    expect(score.points(d(5000, 2))).toBe(20);
    expect(score.points(d(30, 50))).toBe(20);
  });
  it('is 0 when the answers were shown', () => {
    expect(score.points(d(10, 0, true))).toBe(0);
  });
});

describe('read', () => {
  it('accepts a good detail', () => {
    expect(score.read(d(80, 2))).toEqual(d(80, 2));
    expect(score.read(d(2, 0, true))).toEqual(d(2, 0, true));
  });
  it('rejects the impossible and the damaged', () => {
    for (const bad of [null, 5, 'x', {}, d(0), d(-5), d(1.5), d(60, -1), d(60, 1.5), d(60, 1000), d(99999999), { seconds: 60, checks: 0 }, { seconds: '60', checks: 0, shown: false }, { ...d(60), shown: 'no' }]) {
      expect(score.read(bad)).toBeNull();
    }
  });
});

describe('text', () => {
  it('labels and shares without giving an answer away', () => {
    expect(game.label(d(80))).toBe('Solved in 1:20');
    expect(game.label(d(80, 0, true))).toBe('Answers shown');
    expect(game.share(d(65, 1))).toEqual(['Solved in 1:05', '1 Check']);
    expect(game.share(d(65))).toEqual(['Solved in 1:05', 'No Checks']);
    expect(game.share(d(65, 3))[1]).toBe('3 Checks');
  });
});
