// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { generateLevel } from './generate';
import {
  MAX_UNDO,
  SAVE_TIME_EVERY_MS,
  formatDuration,
  isSudokuPlayState,
  reduceSudoku,
  shouldSave,
  startSudoku,
  sudokuBand,
  type SudokuAction,
  type SudokuPlayState,
} from './play';

const level = generateLevel(1);
const solution = [...level.solution].map(Number);
const emptyCells = [...level.givens].flatMap((ch, cell) => (ch === '0' ? [cell] : []));
const givenCell = [...level.givens].findIndex((ch) => ch !== '0');

function run(state: SudokuPlayState, ...actions: SudokuAction[]): SudokuPlayState {
  return actions.reduce(reduceSudoku, state);
}

/** A digit that is not the cell's answer. */
function wrongDigit(cell: number): number {
  return (solution[cell]! % 9) + 1;
}

describe('startSudoku', () => {
  it('starts with the Givens filled, no Notes, nothing selected and no time', () => {
    const state = startSudoku(level);
    expect(state.values.join('')).toBe(level.givens);
    expect(state.notes.every((n) => n === 0)).toBe(true);
    expect(state).toMatchObject({ day: 1, difficulty: 'easy', selected: null, notesMode: false, elapsedMs: 0, phase: 'playing' });
  });

  it('reads . as empty', () => {
    expect(startSudoku({ ...level, givens: level.givens.replace(/0/g, '.') }).givens).toBe(level.givens);
  });
});

describe('placing digits', () => {
  const cell = emptyCells[0]!;

  it('needs a selected cell', () => {
    const state = startSudoku(level);
    expect(run(state, { type: 'digit', digit: 5 })).toBe(state);
  });

  it('writes a digit in the selected empty cell', () => {
    const state = run(startSudoku(level), { type: 'select', cell }, { type: 'digit', digit: 4 });
    expect(state.values[cell]).toBe(4);
    expect(state.revision).toBe(1);
  });

  it('never changes a Given', () => {
    const state = run(startSudoku(level), { type: 'select', cell: givenCell });
    expect(run(state, { type: 'digit', digit: wrongDigit(givenCell) })).toBe(state);
    expect(run(state, { type: 'erase' })).toBe(state);
  });

  it('accepts a wrong digit (conflicts are only shown, never blocked)', () => {
    const state = run(startSudoku(level), { type: 'select', cell }, { type: 'digit', digit: wrongDigit(cell) });
    expect(state.values[cell]).toBe(wrongDigit(cell));
  });

  it('ignores digits outside 1 to 9 and the digit already there', () => {
    const state = run(startSudoku(level), { type: 'select', cell }, { type: 'digit', digit: 3 });
    expect(run(state, { type: 'digit', digit: 0 })).toBe(state);
    expect(run(state, { type: 'digit', digit: 10 })).toBe(state);
    expect(run(state, { type: 'digit', digit: 3 })).toBe(state);
  });
});

describe('Notes', () => {
  const [a] = emptyCells as [number];

  it('toggles pencil marks in Notes mode without placing a digit', () => {
    let state = run(startSudoku(level), { type: 'toggle-notes' }, { type: 'select', cell: a });
    state = run(state, { type: 'digit', digit: 2 }, { type: 'digit', digit: 7 });
    expect(state.values[a]).toBe(0);
    expect(state.notes[a]).toBe((1 << 2) | (1 << 7));
    state = run(state, { type: 'digit', digit: 2 });
    expect(state.notes[a]).toBe(1 << 7);
  });

  it('does not add Notes to a filled cell', () => {
    const state = run(startSudoku(level), { type: 'select', cell: a }, { type: 'digit', digit: 1 }, { type: 'toggle-notes' });
    expect(run(state, { type: 'digit', digit: 2 }).notes[a]).toBe(0);
  });

  it('placing a digit clears its Notes and that digit from Notes in the same row, column and box', () => {
    // Find two empty cells that see each other.
    const peer = emptyCells.find((other) => other !== a && (Math.floor(other / 9) === Math.floor(a / 9) || other % 9 === a % 9))!;
    let state = run(startSudoku(level), { type: 'toggle-notes' });
    state = run(state, { type: 'select', cell: a }, { type: 'digit', digit: 5 }, { type: 'digit', digit: 6 });
    state = run(state, { type: 'select', cell: peer }, { type: 'digit', digit: 5 }, { type: 'digit', digit: 6 });
    state = run(state, { type: 'toggle-notes' }, { type: 'select', cell: a }, { type: 'digit', digit: 5 });
    expect(state.values[a]).toBe(5);
    expect(state.notes[a]).toBe(0);
    expect(state.notes[peer]).toBe(1 << 6);
    // One undo brings both back.
    state = run(state, { type: 'undo' });
    expect(state.values[a]).toBe(0);
    expect(state.notes[a]).toBe((1 << 5) | (1 << 6));
    expect(state.notes[peer]).toBe((1 << 5) | (1 << 6));
  });
});

describe('erase and undo', () => {
  const cell = emptyCells[0]!;

  it('erases a digit or Notes, and does nothing to an empty cell', () => {
    let state = run(startSudoku(level), { type: 'select', cell }, { type: 'digit', digit: 8 }, { type: 'erase' });
    expect(state.values[cell]).toBe(0);
    expect(run(state, { type: 'erase' })).toBe(state);
    state = run(state, { type: 'toggle-notes' }, { type: 'digit', digit: 1 }, { type: 'erase' });
    expect(state.notes[cell]).toBe(0);
  });

  it('undoes moves one at a time, newest first, and stops when there are none', () => {
    const start = startSudoku(level);
    let state = run(start, { type: 'select', cell }, { type: 'digit', digit: 1 }, { type: 'digit', digit: 2 }, { type: 'erase' });
    state = run(state, { type: 'undo' });
    expect(state.values[cell]).toBe(2);
    state = run(state, { type: 'undo' }, { type: 'undo' });
    expect(state.values).toEqual(start.values);
    expect(run(state, { type: 'undo' })).toBe(state);
  });

  it('keeps at most MAX_UNDO moves', () => {
    let state = run(startSudoku(level), { type: 'select', cell });
    for (let i = 0; i < MAX_UNDO + 20; i += 1) state = run(state, { type: 'digit', digit: (i % 9) + 1 });
    expect(state.undo.length).toBe(MAX_UNDO);
  });
});

describe('finishing', () => {
  it('finishes when the grid is full with no conflicts, then locks', () => {
    let state = startSudoku(level);
    for (const cell of emptyCells) state = run(state, { type: 'select', cell }, { type: 'digit', digit: solution[cell]! });
    expect(state.phase).toBe('finished');
    expect(state.values.join('')).toBe(level.solution);
    expect(run(state, { type: 'undo' })).toBe(state);
    expect(run(state, { type: 'tick', elapsedMs: 1000 })).toBe(state);
  });

  it('does not finish while a digit conflicts', () => {
    let state = startSudoku(level);
    const [first, ...rest] = emptyCells as [number, ...number[]];
    state = run(state, { type: 'select', cell: first }, { type: 'digit', digit: wrongDigit(first) });
    for (const cell of rest) state = run(state, { type: 'select', cell }, { type: 'digit', digit: solution[cell]! });
    expect(state.values.every((v) => v !== 0)).toBe(true);
    expect(state.phase).toBe('playing');
    state = run(state, { type: 'select', cell: first }, { type: 'digit', digit: solution[first]! });
    expect(state.phase).toBe('finished');
  });
});

describe('reset', () => {
  it('clears every answer and note, keeps the Givens, and is one step to undo', () => {
    const [a, b] = emptyCells as [number, number, ...number[]];
    const played = run(
      startSudoku(level),
      { type: 'select', cell: a },
      { type: 'digit', digit: wrongDigit(a) },
      { type: 'toggle-notes' },
      { type: 'select', cell: b },
      { type: 'digit', digit: 1 },
      { type: 'tick', elapsedMs: 5000 },
    );
    const fresh = run(played, { type: 'reset' });
    expect(fresh.values).toEqual(startSudoku(level).values);
    expect(fresh.notes.every((notes) => notes === 0)).toBe(true);
    // The clock does not start over.
    expect(fresh.elapsedMs).toBe(5000);
    expect(shouldSave(played, fresh)).toBe(true);
    const back = run(fresh, { type: 'undo' });
    expect([back.values, back.notes]).toEqual([played.values, played.notes]);
  });

  it('does nothing to an untouched grid', () => {
    const start = startSudoku(level);
    expect(run(start, { type: 'reset' })).toBe(start);
  });
});

describe('time', () => {
  it('adds up ticks without counting them as moves', () => {
    const state = run(startSudoku(level), { type: 'tick', elapsedMs: 1000 }, { type: 'tick', elapsedMs: 2500 }, { type: 'tick', elapsedMs: -5 });
    expect(state.elapsedMs).toBe(3500);
    expect(state.revision).toBe(0);
  });

  it('saves every move, but time alone only every SAVE_TIME_EVERY_MS', () => {
    const start = startSudoku(level);
    expect(shouldSave(null, start)).toBe(true);
    const ticked = run(start, { type: 'tick', elapsedMs: SAVE_TIME_EVERY_MS - 1 });
    expect(shouldSave(start, ticked)).toBe(false);
    expect(shouldSave(start, run(ticked, { type: 'tick', elapsedMs: 1 }))).toBe(true);
    expect(shouldSave(start, run(start, { type: 'toggle-notes' }))).toBe(true);
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65_400)).toBe('1:05');
    expect(formatDuration(3_725_000)).toBe('1:02:05');
  });

  it('reacts great within par for the difficulty, good after, never low', () => {
    expect(sudokuBand('easy', 9 * 60_000)).toBe('great');
    expect(sudokuBand('easy', 11 * 60_000)).toBe('good');
    expect(sudokuBand('hard', 29 * 60_000)).toBe('great');
    expect(sudokuBand('hard', 5 * 3_600_000)).toBe('good');
  });
});

describe('isSudokuPlayState', () => {
  it('accepts a real state after a JSON round trip and rejects junk', () => {
    const state = run(startSudoku(level), { type: 'select', cell: emptyCells[0]! }, { type: 'digit', digit: 3 });
    expect(isSudokuPlayState(JSON.parse(JSON.stringify(state)))).toBe(true);
    expect(isSudokuPlayState(null)).toBe(false);
    expect(isSudokuPlayState({ ...state, values: [1, 2] })).toBe(false);
    expect(isSudokuPlayState({ ...state, undo: [[{ cell: 99, value: 0, notes: 0 }]] })).toBe(false);
  });
});
