// The rules of Tiny Crossword and the text form of a saved game. No React in here.

import { MAX_SECONDS, type MiniDetail } from './score';

export const SIZE = 5;
export const CELLS = SIZE * SIZE;

export type Dir = 'A' | 'D';

/** A puzzle as stored: five rows of letters and '#' for a black square, and the clues in numbered order. */
export interface MiniPuzzle {
  rows: readonly string[];
  across: readonly string[];
  down: readonly string[];
}

export interface Entry {
  /** The number printed in the first square. */
  n: number;
  dir: Dir;
  /** Square indexes, 0 to 24, reading order. */
  cells: readonly number[];
  answer: string;
  clue: string;
}

export interface Layout {
  /** The answer letter of each square, or '#'. */
  solution: string;
  entries: readonly Entry[];
  /** The number printed in a square, or 0. */
  numbers: readonly number[];
  /** For each square, the index in `entries` of its across and down entry (-1 for a black square). */
  across: readonly number[];
  down: readonly number[];
}

/** Every run of 3 or more squares in the grid, with its number. Clues are filled in when given. */
export function layoutOf(puzzle: MiniPuzzle): Layout {
  const solution = puzzle.rows.join('');
  const black = (i: number) => solution[i] === '#';
  const runs: { dir: Dir; cells: number[] }[] = [];
  for (let r = 0; r < SIZE; r++) {
    let run: number[] = [];
    for (let c = 0; c <= SIZE; c++) {
      const i = r * SIZE + c;
      if (c < SIZE && !black(i)) run.push(i);
      else {
        if (run.length >= 3) runs.push({ dir: 'A', cells: run });
        run = [];
      }
    }
  }
  for (let c = 0; c < SIZE; c++) {
    let run: number[] = [];
    for (let r = 0; r <= SIZE; r++) {
      const i = r * SIZE + c;
      if (r < SIZE && !black(i)) run.push(i);
      else {
        if (run.length >= 3) runs.push({ dir: 'D', cells: run });
        run = [];
      }
    }
  }
  const starts = [...new Set(runs.map((run) => run.cells[0]))].sort((a, b) => a - b);
  const numberOf = new Map(starts.map((cell, k) => [cell, k + 1]));
  const numbers = new Array<number>(CELLS).fill(0);
  starts.forEach((cell, k) => {
    numbers[cell] = k + 1;
  });
  const sorted = [...runs].sort((a, b) =>
    a.dir === b.dir ? numberOf.get(a.cells[0])! - numberOf.get(b.cells[0])! : a.dir === 'A' ? -1 : 1,
  );
  let a = 0;
  let d = 0;
  const entries: Entry[] = sorted.map((run) => ({
    n: numberOf.get(run.cells[0])!,
    dir: run.dir,
    cells: run.cells,
    answer: run.cells.map((i) => solution[i]).join(''),
    clue: (run.dir === 'A' ? puzzle.across[a++] : puzzle.down[d++]) ?? '',
  }));
  const across = new Array<number>(CELLS).fill(-1);
  const down = new Array<number>(CELLS).fill(-1);
  entries.forEach((entry, k) => {
    for (const cell of entry.cells) (entry.dir === 'A' ? across : down)[cell] = k;
  });
  return { solution, entries, numbers, across, down };
}

export interface MiniState {
  /** 25 characters: a letter a to z, '.' for an empty square, '#' for a black one. */
  cells: string;
  sel: number;
  dir: Dir;
  /** Milliseconds on the clock. */
  elapsed: number;
  checks: number;
  /** 25 characters: '1' where a Check found a wrong letter that has not been changed since. */
  wrong: string;
  status: 'playing' | 'solved' | 'shown';
}

export function newState(layout: Layout): MiniState {
  const cells = [...layout.solution].map((ch) => (ch === '#' ? '#' : '.')).join('');
  const sel = cells.indexOf('.');
  return {
    cells,
    sel: Math.max(0, sel),
    dir: layout.across[Math.max(0, sel)] >= 0 ? 'A' : 'D',
    elapsed: 0,
    checks: 0,
    wrong: '0'.repeat(CELLS),
    status: 'playing',
  };
}

function setChar(text: string, index: number, ch: string): string {
  return text.slice(0, index) + ch + text.slice(index + 1);
}

export function entryAt(layout: Layout, state: Pick<MiniState, 'sel' | 'dir'>): Entry {
  const k = state.dir === 'A' ? layout.across[state.sel] : layout.down[state.sel];
  return layout.entries[k >= 0 ? k : state.dir === 'A' ? layout.down[state.sel] : layout.across[state.sel]];
}

/** Tap a square: select it, or switch direction if it is already selected. */
export function tapCell(layout: Layout, state: MiniState, index: number): MiniState {
  if (state.status !== 'playing' || layout.solution[index] === '#') return state;
  if (index === state.sel) {
    const other: Dir = state.dir === 'A' ? 'D' : 'A';
    const k = other === 'A' ? layout.across[index] : layout.down[index];
    return k >= 0 ? { ...state, dir: other } : state;
  }
  const k = state.dir === 'A' ? layout.across[index] : layout.down[index];
  return { ...state, sel: index, dir: k >= 0 ? state.dir : state.dir === 'A' ? 'D' : 'A' };
}

/**
 * Put a letter in the selected square and move on: to the next empty square of the entry; when that
 * letter finished the entry, to the next clue with an empty square; when typing over letters already
 * there, to the next square of the entry.
 */
export function typeLetter(layout: Layout, state: MiniState, letter: string): MiniState {
  if (state.status !== 'playing' || !/^[a-z]$/.test(letter)) return state;
  const cells = setChar(state.cells, state.sel, letter);
  const wrong = setChar(state.wrong, state.sel, '0');
  const entry = entryAt(layout, state);
  const at = entry.cells.indexOf(state.sel);
  const empty = (i: number) => cells[i] === '.';
  const after = entry.cells.slice(at + 1).find(empty);
  const before = entry.cells.slice(0, at).find(empty);
  if (after !== undefined || before !== undefined) return { ...state, cells, wrong, sel: (after ?? before)! };
  if (state.cells[state.sel] !== '.') {
    return { ...state, cells, wrong, sel: entry.cells[Math.min(at + 1, entry.cells.length - 1)] };
  }
  const k = layout.entries.indexOf(entry);
  for (let step = 1; step < layout.entries.length; step++) {
    const other = layout.entries[(k + step) % layout.entries.length];
    const target = other.cells.find(empty);
    if (target !== undefined) return { ...state, cells, wrong, sel: target, dir: other.dir };
  }
  return { ...state, cells, wrong };
}

/** Clear the selected square, or if it is empty step back and clear the one before it, into the clue before at the start of an entry. */
export function backspace(layout: Layout, state: MiniState): MiniState {
  if (state.status !== 'playing') return state;
  if (state.cells[state.sel] !== '.') {
    return { ...state, cells: setChar(state.cells, state.sel, '.'), wrong: setChar(state.wrong, state.sel, '0') };
  }
  const entry = entryAt(layout, state);
  const at = entry.cells.indexOf(state.sel);
  const k = layout.entries.indexOf(entry);
  const before = layout.entries[(k - 1 + layout.entries.length) % layout.entries.length];
  const prev = at > 0 ? entry.cells[at - 1] : before.cells[before.cells.length - 1];
  return {
    ...state,
    dir: at > 0 ? state.dir : before.dir,
    sel: prev,
    cells: setChar(state.cells, prev, '.'),
    wrong: setChar(state.wrong, prev, '0'),
  };
}

/** Jump to the next (1) or previous (-1) clue, across clues first and then down, wrapping around. */
export function stepClue(layout: Layout, state: MiniState, by: 1 | -1): MiniState {
  if (state.status !== 'playing') return state;
  const here = entryAt(layout, state);
  const at = layout.entries.indexOf(here);
  const total = layout.entries.length;
  const entry = layout.entries[(at + by + total) % total];
  const target = entry.cells.find((i) => state.cells[i] === '.') ?? entry.cells[0];
  return { ...state, dir: entry.dir, sel: target };
}

export function isFull(state: MiniState): boolean {
  return !state.cells.includes('.');
}

export function isSolved(layout: Layout, state: MiniState): boolean {
  return state.cells === layout.solution;
}

/** Whether Check has anything to look at: at least one letter is in. */
export function canCheck(state: MiniState): boolean {
  return state.status === 'playing' && /[a-z]/.test(state.cells);
}

/** Mark every wrong letter and count one Check. */
export function check(layout: Layout, state: MiniState): MiniState {
  if (!canCheck(state)) return state;
  const wrong = [...state.cells].map((ch, i) => (/[a-z]/.test(ch) && ch !== layout.solution[i] ? '1' : '0')).join('');
  return { ...state, wrong, checks: state.checks + 1 };
}

export function showAnswers(layout: Layout, state: MiniState): MiniState {
  if (state.status !== 'playing') return state;
  return { ...state, cells: layout.solution, wrong: '0'.repeat(CELLS), status: 'shown' };
}

export function markSolved(state: MiniState): MiniState {
  return { ...state, status: 'solved', wrong: '0'.repeat(CELLS) };
}

export function detailOf(state: MiniState): MiniDetail {
  return {
    seconds: Math.min(MAX_SECONDS, Math.max(1, Math.floor(state.elapsed / 1000))),
    checks: state.checks,
    shown: state.status === 'shown',
  };
}

// ---- Saved text: mini1|cells|sel|dir|elapsed|checks|wrong|status|savedAt

const STATUS_CODES = { playing: 'p', solved: 's', shown: 'x' } as const;

export function serialize(state: MiniState, now: number): string {
  return [
    'mini1',
    state.cells,
    state.sel,
    state.dir,
    Math.round(state.elapsed),
    state.checks,
    state.wrong,
    STATUS_CODES[state.status],
    Math.round(now),
  ].join('|');
}

/**
 * Reads saved text for this puzzle. Anything damaged or for another grid gives null. The clock is
 * real time: a puzzle still being played gets the time since it was saved, so closing the app,
 * reloading or leaving it in the background never stops the clock.
 */
/** The clock stops here, so it always fits the saved text and the finished detail. */
export const MAX_ELAPSED_MS = MAX_SECONDS * 1000;

export function parse(layout: Layout, text: string | null, now: number): MiniState | null {
  if (!text) return null;
  const part = text.split('|');
  if (part.length !== 9 || part[0] !== 'mini1') return null;
  const [, cells, selText, dir, elapsedText, checksText, wrong, code, atText] = part;
  if (!/^[a-z.#]{25}$/.test(cells) || !/^[01]{25}$/.test(wrong)) return null;
  for (let i = 0; i < CELLS; i++) {
    if ((cells[i] === '#') !== (layout.solution[i] === '#')) return null;
  }
  if (!/^\d{1,2}$/.test(selText) || (dir !== 'A' && dir !== 'D')) return null;
  const sel = Number(selText);
  if (sel >= CELLS || cells[sel] === '#') return null;
  if (!/^\d{1,13}$/.test(atText)) return null;
  if (!/^\d{1,9}$/.test(elapsedText) || !/^\d{1,3}$/.test(checksText)) return null;
  const status = (Object.keys(STATUS_CODES) as (keyof typeof STATUS_CODES)[]).find((k) => STATUS_CODES[k] === code);
  if (!status) return null;
  const state: MiniState = {
    cells,
    sel,
    dir,
    elapsed: Math.min(MAX_ELAPSED_MS, Number(elapsedText) + (status === 'playing' ? Math.max(0, now - Number(atText)) : 0)),
    checks: Number(checksText),
    wrong,
    status,
  };
  const k = dir === 'A' ? layout.across[sel] : layout.down[sel];
  if (k < 0) return null;
  if (status === 'shown' && cells !== layout.solution) return null;
  if (status === 'solved' && cells !== layout.solution) return null;
  return state;
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/** Move the selection one square, skipping nothing: black squares and the edge stop it. */
export function moveSel(layout: Layout, state: MiniState, dr: number, dc: number): MiniState {
  if (state.status !== 'playing') return state;
  const r = Math.floor(state.sel / SIZE) + dr;
  const c = (state.sel % SIZE) + dc;
  if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return state;
  const index = r * SIZE + c;
  if (layout.solution[index] === '#') return state;
  const dir: Dir = dr !== 0 ? 'D' : 'A';
  const k = dir === 'A' ? layout.across[index] : layout.down[index];
  return { ...state, sel: index, dir: k >= 0 ? dir : state.dir };
}
