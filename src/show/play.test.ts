import { describe, expect, test } from 'vitest';
import {
  boardScore,
  currentScore,
  doubleKey,
  doubleWagerPresets,
  maxDoubleWager,
  maxPossible,
  maxWager,
  reduceShow,
  showBand,
  showResult,
  startShow,
  wagerPresets,
  type ShowEvent,
  type ShowState,
} from './play';
import { makeShowLevel } from './test-level';

const level = makeShowLevel(3);

function run(events: ShowEvent[], state: ShowState = startShow(level)): ShowState {
  return events.reduce((s, e) => reduceShow(level, s, e), state);
}

/** Plays every board clue; `right(column, row)` says whether to pick the right choice. */
function playBoard(right: (c: number, r: number) => boolean): ShowState {
  let state = run([{ type: 'start' }]);
  for (let c = 0; c < 3; c += 1) {
    for (let r = 0; r < 3; r += 1) {
      state = run([{ type: 'open', column: c, row: r }, { type: 'double-wager', amount: 100 * (r + 1) }, { type: 'answer', choice: right(c, r) ? 0 : 2 }, { type: 'next' }], state);
    }
  }
  return state;
}

test('starts at the intro and moves to the board', () => {
  const state = startShow(level);
  expect(state.phase).toBe('intro');
  expect(run([{ type: 'start' }]).phase).toBe('board');
});

test('a clue opens, locks in an answer and goes back to the board', () => {
  let state = run([{ type: 'start' }, { type: 'open', column: 1, row: 2 }]);
  expect(state).toMatchObject({ phase: 'clue', current: '1-2' });
  state = run([{ type: 'answer', choice: 0 }], state);
  expect(state).toMatchObject({ phase: 'reveal', picks: { '1-2': 0 } });
  expect(boardScore(level, state)).toBe(300);
  // A second answer while revealing changes nothing.
  expect(run([{ type: 'answer', choice: 1 }], state)).toBe(state);
  state = run([{ type: 'next' }], state);
  expect(state).toMatchObject({ phase: 'board', current: null });
});

test('a wrong answer scores nothing and never goes negative', () => {
  const state = run([{ type: 'start' }, { type: 'open', column: 0, row: 0 }, { type: 'answer', choice: 3 }]);
  expect(boardScore(level, state)).toBe(0);
});

test('a played clue cannot be opened again, and clues can be played in any order', () => {
  let state = run([{ type: 'start' }, { type: 'open', column: 2, row: 2 }, { type: 'answer', choice: 0 }, { type: 'next' }]);
  expect(run([{ type: 'open', column: 2, row: 2 }], state)).toBe(state);
  state = run([{ type: 'open', column: 0, row: 1 }], state);
  expect(state.current).toBe('0-1');
});

test('events that do not fit the phase are ignored', () => {
  const intro = startShow(level);
  expect(run([{ type: 'open', column: 0, row: 0 }], intro)).toBe(intro);
  const board = run([{ type: 'start' }]);
  expect(run([{ type: 'open', column: 5, row: 0 }], board)).toBe(board);
  expect(run([{ type: 'answer', choice: 0 }], board)).toBe(board);
  expect(run([{ type: 'wager', amount: 0 }], board)).toBe(board);
  const clue = run([{ type: 'open', column: 0, row: 0 }], board);
  expect(run([{ type: 'answer', choice: 4 }], clue)).toBe(clue);
  expect(run([{ type: 'answer', choice: 1.5 }], clue)).toBe(clue);
});

test('after the ninth clue comes the wager, then the final', () => {
  const state = playBoard(() => true);
  expect(state.phase).toBe('wager');
  expect(boardScore(level, state)).toBe(1800);
  expect(maxWager(1800)).toBe(1800);
  const final = run([{ type: 'wager', amount: 600 }], state);
  expect(final).toMatchObject({ phase: 'final', wager: 600 });
});

test('a wager above the limit or negative is refused', () => {
  const state = playBoard((c) => c === 0); // 600 points
  expect(run([{ type: 'wager', amount: 700 }], state)).toBe(state);
  expect(run([{ type: 'wager', amount: -100 }], state)).toBe(state);
  expect(run([{ type: 'wager', amount: 600 }], state).phase).toBe('final');
});

test('under 300 points she may still wager up to 300', () => {
  expect(maxWager(0)).toBe(300);
  expect(maxWager(200)).toBe(300);
  expect(maxWager(400)).toBe(400);
  const state = playBoard(() => false);
  expect(run([{ type: 'wager', amount: 300 }], state).wager).toBe(300);
});

test('a right final adds the wager, a wrong one subtracts it but never below 0', () => {
  const base = playBoard((c, r) => c === 0 && r < 2); // 300 points
  const right = run([{ type: 'wager', amount: 300 }, { type: 'answer', choice: 1 }], base);
  expect(right.phase).toBe('final-reveal');
  expect(currentScore(level, right)).toBe(600);
  const wrong = run([{ type: 'wager', amount: 300 }, { type: 'answer', choice: 0 }], base);
  expect(currentScore(level, wrong)).toBe(0);
  const zeroBoard = playBoard(() => false);
  const wrongFromZero = run([{ type: 'wager', amount: 300 }, { type: 'answer', choice: 0 }], zeroBoard);
  expect(currentScore(level, wrongFromZero)).toBe(0);
});

test('the result lists every clue and the final', () => {
  // 300 points from the three right, minus the 200 wagered and lost on the Double Blueberry (0-1 on day 3).
  const board = playBoard((c, r) => r === 0);
  const done = run([{ type: 'wager', amount: 200 }, { type: 'answer', choice: 1 }, { type: 'next' }], board);
  expect(done.phase).toBe('finished');
  const result = showResult(level, done)!;
  expect(result).toMatchObject({
    day: 3,
    score: 300,
    boardScore: 100,
    boardMax: 1800,
    maxPossible: 6400,
    correctCount: 3,
    band: 'low',
    final: { category: 'pop-culture', wager: 200, picked: 1, answer: 1, correct: true },
  });
  expect(result.clues).toHaveLength(9);
  expect(result.clues[0]).toMatchObject({ column: 0, row: 0, category: 'blueberry', value: 100, correct: true });
  expect(result.clues[1]).toMatchObject({ column: 0, row: 1, picked: 2, answer: 0, correct: false, double: true, points: -200 });
  expect(result.clues[0]).toMatchObject({ double: false, points: 100 });
  expect(showResult(level, board)).toBeNull();
});

test('max possible: the Double Blueberry last with everything on it, then all in on the final', () => {
  // 1600 from the other eight, doubled by the Double Blueberry to 3200, doubled by the final.
  expect(maxPossible(level)).toBe(6400);
});

test('the Double Blueberry is a 200 or 300 clue, the same one all day', () => {
  for (let day = 1; day <= 30; day += 1) {
    const key = doubleKey(makeShowLevel(day));
    expect(key).toMatch(/^[0-2]-[12]$/);
    expect(doubleKey(makeShowLevel(day))).toBe(key);
  }
  expect(new Set(Array.from({ length: 30 }, (_, i) => doubleKey(makeShowLevel(i + 1)))).size).toBeGreaterThan(3);
});

test('opening the Double Blueberry asks for a wager; right wins it and wrong loses it', () => {
  expect(doubleKey(level)).toBe('0-1');
  const earned = run([{ type: 'start' }, { type: 'open', column: 2, row: 2 }, { type: 'answer', choice: 0 }, { type: 'next' }]);
  const found = run([{ type: 'open', column: 0, row: 1 }], earned);
  expect(found).toMatchObject({ phase: 'double', current: '0-1', doubleWager: null });
  // An answer is not accepted before the wager, and the wager must be 1 to her score (300 here).
  expect(run([{ type: 'answer', choice: 0 }], found)).toBe(found);
  expect(run([{ type: 'double-wager', amount: 0 }], found)).toBe(found);
  expect(run([{ type: 'double-wager', amount: 400 }], found)).toBe(found);

  const wagered = run([{ type: 'double-wager', amount: 300 }], found);
  expect(wagered).toMatchObject({ phase: 'clue', doubleWager: 300 });
  expect(boardScore(level, run([{ type: 'answer', choice: 0 }], wagered))).toBe(600);
  expect(boardScore(level, run([{ type: 'answer', choice: 2 }], wagered))).toBe(0);
  expect(doubleWagerPresets(maxDoubleWager(0))).toEqual([100, 200, 300]);
});

test('a save from before the Double Blueberry scores that clue as an ordinary one', () => {
  const old = { ...run([{ type: 'start' }]), picks: { '0-1': 0 }, doubleWager: undefined as unknown as null };
  expect(boardScore(level, old)).toBe(200);
});

test('wager presets', () => {
  expect(wagerPresets(300)).toEqual([0, 100, 200, 300]);
  expect(wagerPresets(600)).toEqual([0, 200, 400, 600]);
  expect(wagerPresets(1800)).toEqual([0, 600, 1200, 1800]);
  expect(wagerPresets(1000)).toEqual([0, 300, 700, 1000]);
  expect(wagerPresets(400)).toEqual([0, 100, 300, 400]);
});

describe('bands', () => {
  test.each([
    [0, 'low'],
    [599, 'low'],
    [600, 'good'],
    [1199, 'good'],
    [1200, 'great'],
    [3600, 'great'],
  ] as const)('%i of a 1800 board is %s', (score, band) => {
    expect(showBand(score, 1800)).toBe(band);
  });
});

test('state survives a JSON round trip', () => {
  const state = run([{ type: 'start' }, { type: 'open', column: 1, row: 1 }, { type: 'answer', choice: 0 }]);
  expect(JSON.parse(JSON.stringify(state))).toEqual(state);
});
