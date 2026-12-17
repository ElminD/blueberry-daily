import { describe, expect, test } from 'vitest';
import { PUZZLE_COUNT } from './index';
import { NEW_STATE, begin, choose, expire, isMarks, label, next, parse, phaseOf, pointsOfMarks, serialize, shareSquares, speedBonus, type QuickState } from './rules';
import { ALL_PUZZLES, puzzleFor } from './questions';
import { score } from './score';
import { questionProblems, setProblems } from './validate';

const T0 = 1_000_000;

function answerAll(marksWanted: ('right' | 'wrong')[], elapsed: number): QuickState {
  let s = begin(NEW_STATE, T0);
  let clock = T0;
  marksWanted.forEach((want, i) => {
    const q = puzzleFor(1)[i];
    s = choose(s, want === 'right' ? q.a : (q.a + 1) % 4, q.a, clock + elapsed);
    clock += elapsed;
    s = next(s, clock);
  });
  return s;
}

describe('speed and points', () => {
  test('bonus bands', () => {
    expect(speedBonus(0)).toBe(3);
    expect(speedBonus(4000)).toBe(3);
    expect(speedBonus(4001)).toBe(2);
    expect(speedBonus(7000)).toBe(2);
    expect(speedBonus(7001)).toBe(1);
    expect(speedBonus(9999)).toBe(1);
  });
  test('points at both ends', () => {
    expect(pointsOfMarks('3333333333')).toBe(100);
    expect(pointsOfMarks('1111111111')).toBe(80);
    expect(pointsOfMarks('MWMWMWMWMW')).toBe(0);
    expect(pointsOfMarks('3W2M1WWW33')).toBe(10 + 9 + 8 + 10 + 10);
  });
});

describe('playing', () => {
  test('a fast right answer, a wrong one, and a miss', () => {
    let s = begin(NEW_STATE, T0);
    expect(phaseOf(s)).toBe('asking');
    const q0 = puzzleFor(1)[0];
    s = choose(s, q0.a, q0.a, T0 + 1500);
    expect(s.marks).toBe('3');
    expect(phaseOf(s)).toBe('answered');
    expect(choose(s, 0, q0.a, T0 + 2000)).toBe(s);
    s = next(s, T0 + 3000);
    const q1 = puzzleFor(1)[1];
    s = choose(s, (q1.a + 1) % 4, q1.a, T0 + 4000);
    expect(s.marks).toBe('3W');
    s = next(s, T0 + 5000);
    expect(expire(s, T0 + 14_999)).toBe(s);
    const out = expire(s, T0 + 15_000);
    expect(out.marks).toBe('3WM');
    expect(out.pick).toBe(-1);
  });
  test('a tap after the deadline is a miss', () => {
    const s = choose(begin(NEW_STATE, T0), 0, 0, T0 + 10_500);
    expect(s.marks).toBe('M');
  });
  test('ten questions end the game', () => {
    const s = answerAll(Array(10).fill('right'), 2000);
    expect(phaseOf(s)).toBe('done');
    expect(s.marks).toBe('3333333333');
  });
});

describe('saving', () => {
  test('round trip at every step', () => {
    let s = begin(NEW_STATE, T0);
    for (let i = 0; i < 10; i += 1) {
      expect(parse(serialize(s))).toEqual(s);
      s = choose(s, 0, 1, T0 + 5000 + i);
      expect(parse(serialize(s))).toEqual(s);
      s = next(s, T0 + 6000 + i);
    }
    expect(parse(serialize(s))).toEqual(s);
  });
  test('damaged text starts fresh', () => {
    for (const bad of [null, '', 'nope', '{}', '[]', '{"v":1}', '{"v":1,"i":3,"s":5,"m":"","p":null}', '{"v":1,"i":0,"s":0,"m":"X","p":null}', '{"v":1,"i":0,"s":1,"m":"3","p":7}', '{"v":1,"i":11,"s":0,"m":"","p":null}', '{"v":1,"i":0,"s":-4,"m":"","p":null}', '{"v":1,"i":0,"s":1,"m":"W","p":-1}']) {
      expect(parse(bad)).toEqual(NEW_STATE);
    }
  });
  test('a question that ran out while closed is missed on reopening', () => {
    const saved = serialize(begin(NEW_STATE, T0));
    expect(expire(parse(saved), T0 + 60_000).marks).toBe('M');
  });
});

describe('score.read', () => {
  test('accepts a real result and refuses the rest', () => {
    expect(score.read({ marks: '33WM221111' })).toEqual({ marks: '33WM221111' });
    for (const bad of [null, 5, {}, { marks: '333' }, { marks: '33333333334' }, { marks: 'xxxxxxxxxx' }, { marks: 3333333333 }, { marks: '33333333333' }]) {
      expect(score.read(bad)).toBeNull();
    }
  });
  test('label and share do not name any answer', () => {
    expect(label('33WM221111')).toBe('8 of 10');
    expect(shareSquares('3WM')).toBe('\u{1F7E9}\u{1F7E5}⬛');
    expect(isMarks('3W')).toBe(false);
  });
});

describe('the puzzles', () => {
  test('the count in index.ts matches the file', () => {
    expect(ALL_PUZZLES.length).toBe(PUZZLE_COUNT);
  });
  test('every question passes', () => {
    ALL_PUZZLES.forEach((day) => day.forEach((q) => expect(questionProblems(q)).toEqual([])));
  });
  test('the whole set passes', () => {
    expect(setProblems(ALL_PUZZLES)).toEqual([]);
  });
});
