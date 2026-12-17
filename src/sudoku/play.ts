// Playing one Sudoku Level, as a pure reducer: every move returns a new state
// that can be saved as JSON and resumed later. No React here.
import type { ScoreBand } from '../game/score';
import type { Difficulty } from './difficulty';
import { CELL_COUNT, PEERS, findConflicts, parseGrid } from './grid';
import type { SudokuLevel } from './types';

/** One cell as it was before a move, so the move can be undone. */
export interface CellBefore {
  cell: number;
  value: number;
  notes: number;
}

export interface SudokuPlayState {
  day: number;
  difficulty: Difficulty;
  /** The Level's Givens, 81 characters with 0 for empty. Given cells can never change. */
  givens: string;
  /** Every cell's digit (Givens included), 0 for empty. */
  values: number[];
  /** Notes per cell as a bitmask: bit d set means note d is shown. */
  notes: number[];
  selected: number | null;
  /** True while digits are written as Notes instead of answers. */
  notesMode: boolean;
  /** Moves to undo, newest last. Each lists the cells it changed as they were before. */
  undo: CellBefore[][];
  /** Time spent with the Level open, quietly counted for the finish screen. */
  elapsedMs: number;
  /** Goes up with every change worth saving at once (a move, an undo, the Notes switch). */
  revision: number;
  phase: 'playing' | 'finished';
}

export type SudokuAction =
  | { type: 'select'; cell: number }
  | { type: 'digit'; digit: number }
  | { type: 'erase' }
  | { type: 'toggle-notes' }
  | { type: 'undo' }
  /** Back to the Givens. One move, so Undo brings everything back. */
  | { type: 'reset' }
  | { type: 'tick'; elapsedMs: number };

/** Older moves are dropped past this many, so the saved state stays small. */
export const MAX_UNDO = 200;

export function startSudoku(level: SudokuLevel): SudokuPlayState {
  const values = parseGrid(level.givens);
  if (!values) throw new Error(`Sudoku Level for day ${level.day} has malformed Givens`);
  return {
    day: level.day,
    difficulty: level.difficulty,
    givens: values.join(''),
    values,
    notes: new Array<number>(CELL_COUNT).fill(0),
    selected: null,
    notesMode: false,
    undo: [],
    elapsedMs: 0,
    revision: 0,
    phase: 'playing',
  };
}

export function isGiven(state: Pick<SudokuPlayState, 'givens'>, cell: number): boolean {
  return state.givens[cell] !== '0';
}

function isFinished(values: readonly number[]): boolean {
  return values.every((value) => value !== 0) && findConflicts(values).size === 0;
}

/** Applies changed cells, remembering how they were for undo. */
function commit(state: SudokuPlayState, changes: Map<number, { value: number; notes: number }>): SudokuPlayState {
  if (changes.size === 0) return state;
  const values = [...state.values];
  const notes = [...state.notes];
  const before: CellBefore[] = [];
  for (const [cell, next] of changes) {
    before.push({ cell, value: values[cell]!, notes: notes[cell]! });
    values[cell] = next.value;
    notes[cell] = next.notes;
  }
  const undo = [...state.undo, before].slice(-MAX_UNDO);
  const phase = isFinished(values) ? 'finished' : 'playing';
  return { ...state, values, notes, undo, phase, revision: state.revision + 1 };
}

function placeDigit(state: SudokuPlayState, cell: number, digit: number): SudokuPlayState {
  if (state.values[cell] === digit) return state;
  const changes = new Map([[cell, { value: digit, notes: 0 }]]);
  // A placed digit clears itself from the Notes of every cell it now rules out.
  const bit = 1 << digit;
  for (const peer of PEERS[cell]!) {
    const peerNotes = state.notes[peer]!;
    if (peerNotes & bit) changes.set(peer, { value: state.values[peer]!, notes: peerNotes & ~bit });
  }
  return commit(state, changes);
}

function toggleNote(state: SudokuPlayState, cell: number, digit: number): SudokuPlayState {
  if (state.values[cell] !== 0) return state;
  return commit(state, new Map([[cell, { value: 0, notes: state.notes[cell]! ^ (1 << digit) }]]));
}

export function reduceSudoku(state: SudokuPlayState, action: SudokuAction): SudokuPlayState {
  if (state.phase === 'finished') return state;
  switch (action.type) {
    case 'select': {
      const cell = action.cell;
      if (!Number.isInteger(cell) || cell < 0 || cell >= CELL_COUNT || cell === state.selected) return state;
      return { ...state, selected: cell };
    }
    case 'digit': {
      const { selected } = state;
      if (selected === null || isGiven(state, selected)) return state;
      if (!Number.isInteger(action.digit) || action.digit < 1 || action.digit > 9) return state;
      return state.notesMode ? toggleNote(state, selected, action.digit) : placeDigit(state, selected, action.digit);
    }
    case 'erase': {
      const { selected } = state;
      if (selected === null || isGiven(state, selected)) return state;
      if (state.values[selected] === 0 && state.notes[selected] === 0) return state;
      return commit(state, new Map([[selected, { value: 0, notes: 0 }]]));
    }
    case 'toggle-notes':
      return { ...state, notesMode: !state.notesMode, revision: state.revision + 1 };
    case 'reset': {
      const changes = new Map<number, { value: number; notes: number }>();
      for (let cell = 0; cell < CELL_COUNT; cell++) {
        if (!isGiven(state, cell) && (state.values[cell] !== 0 || state.notes[cell] !== 0)) changes.set(cell, { value: 0, notes: 0 });
      }
      // The time keeps running: starting the grid over does not start the clock over.
      return commit(state, changes);
    }
    case 'undo': {
      const last = state.undo[state.undo.length - 1];
      if (!last) return state;
      const values = [...state.values];
      const notes = [...state.notes];
      for (const { cell, value, notes: cellNotes } of last) {
        values[cell] = value;
        notes[cell] = cellNotes;
      }
      return { ...state, values, notes, undo: state.undo.slice(0, -1), revision: state.revision + 1 };
    }
    case 'tick':
      if (!(action.elapsedMs > 0)) return state;
      return { ...state, elapsedMs: state.elapsedMs + action.elapsedMs };
  }
}

/** Save at least this often while only the time changes. */
export const SAVE_TIME_EVERY_MS = 15_000;

/**
 * Whether a new state should be written to storage, given the last one that
 * was: always after a move or on finishing, but for time alone only every
 * SAVE_TIME_EVERY_MS, so the clock does not write every second.
 */
export function shouldSave(lastSaved: SudokuPlayState | null, next: SudokuPlayState): boolean {
  if (!lastSaved) return true;
  return (
    next.revision !== lastSaved.revision ||
    next.phase !== lastSaved.phase ||
    next.elapsedMs - lastSaved.elapsedMs >= SAVE_TIME_EVERY_MS
  );
}

/** Times a finish counts as quick, for Blueberry's Score Reaction. */
export const PAR_MS: Readonly<Record<Difficulty, number>> = {
  easy: 10 * 60_000,
  medium: 18 * 60_000,
  hard: 30 * 60_000,
};

/**
 * Blueberry's Score Reaction for a solved Sudoku. Solving it is always at least
 * good; within the par time for its difficulty it is great. Never low.
 */
export function sudokuBand(difficulty: Difficulty, elapsedMs: number): ScoreBand {
  return elapsedMs <= PAR_MS[difficulty] ? 'great' : 'good';
}

/** "4:05" or "1:02:09". */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}

function isCellBefore(value: unknown): value is CellBefore {
  if (typeof value !== 'object' || value === null) return false;
  const { cell, value: digit, notes } = value as Record<string, unknown>;
  return (
    Number.isInteger(cell) &&
    (cell as number) >= 0 &&
    (cell as number) < CELL_COUNT &&
    Number.isInteger(digit) &&
    Number.isInteger(notes)
  );
}

/** True if saved JSON looks like a play state for this Level (used when loading progress). */
export function isSudokuPlayState(value: unknown): value is SudokuPlayState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const digitsArray = (a: unknown, max: number) =>
    Array.isArray(a) && a.length === CELL_COUNT && a.every((n) => Number.isInteger(n) && n >= 0 && n <= max);
  return (
    typeof v.day === 'number' &&
    (v.difficulty === 'easy' || v.difficulty === 'medium' || v.difficulty === 'hard') &&
    typeof v.givens === 'string' &&
    /^[0-9]{81}$/.test(v.givens) &&
    digitsArray(v.values, 9) &&
    digitsArray(v.notes, 0b1111111110) &&
    (v.selected === null || (Number.isInteger(v.selected) && (v.selected as number) >= 0 && (v.selected as number) < CELL_COUNT)) &&
    typeof v.notesMode === 'boolean' &&
    Array.isArray(v.undo) &&
    v.undo.every((move) => Array.isArray(move) && move.every(isCellBefore)) &&
    typeof v.elapsedMs === 'number' &&
    typeof v.revision === 'number' &&
    (v.phase === 'playing' || v.phase === 'finished')
  );
}
