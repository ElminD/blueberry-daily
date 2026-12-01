import { describe, expect, test } from 'vitest';
import {
  boardScore,
  currentScore,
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
      state = run([{ type: 'open', column: c, row: r }, { type: 'answer', choice: right(c, r) ? 0 : 2 }, { type: 'next' }], state);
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
  const board = playBoard((c, r) => r === 0); // 300 points, 3 right
  const done = run([{ type: 'wager', amount: 200 }, { type: 'answer', choice: 1 }, { type: 'next' }], board);
  expect(done.phase).toBe('finished');
  const result = showResult(level, done)!;
  expect(result).toMatchObject({
    day: 3,
    score: 500,
    boardScore: 300,
    boardMax: 1800,
    maxPossible: 3600,
    correctCount: 3,
    band: 'low',
    final: { category: 'pop-culture', wager: 200, picked: 1, answer: 1, correct: true },
  });
  expect(result.clues).toHaveLength(9);
  expect(result.clues[0]).toMatchObject({ column: 0, row: 0, category: 'blueberry', value: 100, correct: true });
  expect(result.clues[1]).toMatchObject({ column: 0, row: 1, picked: 2, answer: 0, correct: false });
  expect(showResult(level, board)).toBeNull();
});

test('max possible is a perfect board doubled', () => {
  expect(maxPossible(level)).toBe(3600);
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
