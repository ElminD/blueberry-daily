import { describe, expect, test } from 'vitest';
import { puzzleFor, shareAt } from './puzzle';
import {
  FRESH_STATE,
  addTap,
  decodeState,
  detailOf,
  encodeState,
  evaluate,
  factLine,
  relativeTaps,
  roundOf,
  scoreAim,
  scoreAngle,
  scoreBeat,
  scoreCount,
  scoreHalve,
  truthT,
} from './rules';

describe('scoring', () => {
  test('exact answers score 100 and wild ones near 0', () => {
    expect(scoreCount(27, 27)).toBe(100);
    expect(scoreAim(70, 70)).toBe(100);
    expect(scoreAngle(80, 80)).toBe(100);
    expect(scoreBeat([0, 500, 1000, 1500], 500)).toBe(100);
    expect(scoreHalve(truthT(puzzleFor(3)), puzzleFor(3))).toBe(100);
    expect(scoreCount(60, 15)).toBe(0);
    expect(scoreAim(10, 90)).toBeLessThan(5);
    expect(scoreAngle(0, 150)).toBe(0);
    expect(scoreHalve(0, puzzleFor(3))).toBe(0);
  });

  test('a careful answer lands between 70 and 95, and worse answers never score higher', () => {
    expect(scoreCount(26, 27)).toBeGreaterThanOrEqual(90);
    expect(scoreCount(29, 27)).toBeGreaterThanOrEqual(75);
    expect(scoreAim(65, 70)).toBeGreaterThanOrEqual(75);
    expect(scoreAngle(85, 80)).toBeGreaterThanOrEqual(70);
    const p = puzzleFor(10);
    const t = truthT(p);
    let ts = t;
    while (shareAt(p.halve, ts) < 0.53) ts += 0.001;
    expect(scoreHalve(ts, p)).toBeGreaterThanOrEqual(70);
    for (let miss = 0; miss < 60; miss++) {
      expect(scoreAngle(80 + miss + 1, 80)).toBeLessThanOrEqual(scoreAngle(80 + miss, 80));
      expect(scoreAim(50 + miss + 1, 50)).toBeLessThanOrEqual(scoreAim(50 + miss, 50));
    }
    for (let miss = 0; miss < 40; miss++) {
      expect(scoreCount(20 + miss + 1, 20)).toBeLessThanOrEqual(scoreCount(20 + miss, 20));
    }
  });

  test('the misses that earn about 75 are fair for a person on a phone', () => {
    // Count: 11% off. Aim: 7% of the room. Angle: 6 degrees. Halve: 3.5 points from half.
    expect(scoreCount(111, 100)).toBeGreaterThanOrEqual(74);
    expect(scoreCount(111, 100)).toBeLessThanOrEqual(78);
    expect(scoreAim(57, 50)).toBeGreaterThanOrEqual(75);
    expect(scoreAim(57, 50)).toBeLessThanOrEqual(79);
    expect(scoreAngle(96, 90)).toBeGreaterThanOrEqual(73);
    expect(scoreAngle(96, 90)).toBeLessThanOrEqual(77);
    // Beat: 5% off the tempo and a 5% wobble together.
    const beat = scoreBeat([0, 500, 1050, 1575], 500);
    expect(beat).toBeGreaterThanOrEqual(70);
    expect(beat).toBeLessThanOrEqual(85);
  });

  test('scoring is symmetric for too many and too few in angle and aim', () => {
    expect(scoreAngle(70, 80)).toBe(scoreAngle(90, 80));
    expect(scoreAim(60, 70)).toBe(scoreAim(80, 70));
  });
});

describe('the beat round', () => {
  const interval = 500;

  test('a constant delay does not count against her', () => {
    const early = [100, 600, 1100, 1600];
    const late = early.map((t) => t + 5000);
    expect(scoreBeat(early, interval)).toBe(100);
    expect(scoreBeat(late, interval)).toBe(100);
    expect(scoreBeat(relativeTaps(late), interval)).toBe(100);
  });

  test('the wrong tempo and an uneven beat both cost points', () => {
    const steadyButSlow = scoreBeat([0, 600, 1200, 1800], interval);
    const steadyButFast = scoreBeat([0, 400, 800, 1200], interval);
    const uneven = scoreBeat([0, 400, 1000, 1500], interval);
    expect(steadyButSlow).toBeLessThan(75);
    expect(steadyButFast).toBeLessThan(75);
    expect(uneven).toBeLessThan(90);
    expect(scoreBeat([0, 515, 1020, 1530], interval)).toBeGreaterThan(90);
  });

  test('broken taps score 0', () => {
    expect(scoreBeat([0, 0, 0, 0], interval)).toBe(0);
    expect(scoreBeat([0], interval)).toBe(0);
  });

  test('a long pause starts her taps over', () => {
    let taps: number[] = [];
    taps = addTap(taps, 0, interval);
    taps = addTap(taps, 450, interval);
    expect(taps).toEqual([0, 450]);
    taps = addTap(taps, 450 + 1300, interval);
    expect(taps).toEqual([1750]);
  });
});

describe('the halving round', () => {
  test('the fair line gives exactly half', () => {
    const p = puzzleFor(42);
    expect(shareAt(p.halve, truthT(p))).toBeCloseTo(0.5, 6);
  });
});

describe('saved text', () => {
  const answers = [[22], [71.5], [100], [0, 500, 1010, 1495], [0.41]];

  test('round trips at every point of a game', () => {
    for (let n = 0; n <= 5; n++) {
      for (const step of ['ready', 'shown', 'reveal'] as const) {
        if (step === 'reveal' && n === 0) continue;
        if (step !== 'reveal' && n === 5) continue;
        const state = { answers: answers.slice(0, n), step };
        expect(decodeState(encodeState(state))).toEqual(state);
      }
    }
  });

  test('knows which round it is on', () => {
    expect(roundOf(FRESH_STATE)).toBe(0);
    expect(roundOf({ answers: [[20]], step: 'reveal' })).toBe(0);
    expect(roundOf({ answers: [[20]], step: 'shown' })).toBe(1);
    expect(roundOf({ answers, step: 'reveal' })).toBe(4);
  });

  test('damaged text starts fresh instead of crashing', () => {
    const bad = [
      null,
      '',
      'nope',
      '{',
      '[]',
      '{"v":2,"a":[],"s":"ready"}',
      '{"v":1,"a":[],"s":"done"}',
      '{"v":1,"a":[],"s":"reveal"}',
      '{"v":1,"a":[[1.5]],"s":"ready"}',
      '{"v":1,"a":[[20],[200]],"s":"ready"}',
      '{"v":1,"a":[[20],[50],[400]],"s":"ready"}',
      '{"v":1,"a":[[20],[50],[40],[0,5,5,9]],"s":"ready"}',
      '{"v":1,"a":[[20],[50],[40],[0,5]],"s":"ready"}',
      '{"v":1,"a":[[20],[50],[40],[0,5,9,12],[2]],"s":"ready"}',
      '{"v":1,"a":[[20],[50],[40],[0,5,9,12],[0.5],[1]],"s":"reveal"}',
      '{"v":1,"a":[["x"]],"s":"ready"}',
    ];
    for (const text of bad) expect(decodeState(text)).toBeNull();
  });

  test('detail comes from the answers alone', () => {
    const p = puzzleFor(1);
    const detail = detailOf(p, answers);
    expect(detail.scores).toHaveLength(5);
    detail.scores.forEach((s, i) => expect(s).toBe(evaluate(p, i, answers[i]).score));
    detail.facts.forEach((f, i) => expect(factLine(p, i, f).length).toBeGreaterThan(5));
  });
});
