// The rules of Four of a Kind and the text form of a saved game. No React, no clock.
// A tile is a number from 0 to 15: tile t belongs to group (t >> 2), and groups are written
// easiest first, so a group's number is also its difficulty (0 easiest, 3 hardest).
import { MAX_MISTAKES, type GroupsDetail } from './score';

export const TILES = 16;
export const GROUP_SIZE = 4;

export const groupOf = (tile: number): number => tile >> 2;

export interface GroupsState {
  /** Every tile once, in the order they sit on the board. */
  order: number[];
  /** Each guess she made, as four tile numbers sorted low to high, oldest first. */
  guesses: number[][];
  /** The tiles picked right now, in the order tapped. */
  selected: number[];
}

export type Status = 'playing' | 'won' | 'lost';

export interface Derived {
  /** Groups found, in the order found. The last one may have been found for her. */
  found: number[];
  mistakes: number;
  /** One row per guess (and the final automatic one): each tile's true group. */
  rows: number[][];
  status: Status;
}

const isTile = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < TILES;

/** Which tiles are still on the board, in board order. */
export function remainingTiles(state: GroupsState, derived: Derived): number[] {
  return state.order.filter((tile) => !derived.found.includes(groupOf(tile)));
}

/** Replays the guesses. Returns null when they could not have happened. */
export function derive(state: GroupsState): Derived | null {
  const found: number[] = [];
  const rows: number[][] = [];
  const wrong = new Set<string>();
  let mistakes = 0;
  for (const guess of state.guesses) {
    if (found.length >= 3 || mistakes >= MAX_MISTAKES) return null;
    if (guess.length !== GROUP_SIZE || !guess.every(isTile) || new Set(guess).size !== GROUP_SIZE) return null;
    const groups = guess.map(groupOf);
    if (groups.some((group) => found.includes(group))) return null;
    rows.push(groups);
    if (groups.every((group) => group === groups[0])) {
      found.push(groups[0]);
    } else {
      const key = [...guess].sort((a, b) => a - b).join(',');
      if (wrong.has(key)) return null;
      wrong.add(key);
      mistakes += 1;
    }
  }
  if (found.length === 3 && mistakes < MAX_MISTAKES) {
    const last = [0, 1, 2, 3].find((group) => !found.includes(group)) as number;
    found.push(last);
    rows.push([last, last, last, last]);
  }
  const status: Status = found.length === 4 ? 'won' : mistakes >= MAX_MISTAKES ? 'lost' : 'playing';
  return { found, mistakes, rows, status };
}

export function detailOf(derived: Derived): GroupsDetail | null {
  if (derived.status === 'playing') return null;
  return { solved: derived.status === 'won', rows: derived.rows };
}

// ---- Starting order and shuffling ----

/** A small seeded generator, so a puzzle starts the same way for everyone. */
function seeded(seed: number): () => number {
  let s = (seed * 2654435761 + 12345) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(items: readonly number[], random: () => number): number[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** True when a whole row of four on the board is one group, which would give a group away. */
function givesAway(order: readonly number[]): boolean {
  for (let row = 0; row < order.length; row += GROUP_SIZE) {
    const groups = order.slice(row, row + GROUP_SIZE).map(groupOf);
    if (groups.length === GROUP_SIZE && groups.every((group) => group === groups[0])) return true;
  }
  return false;
}

export function startingOrder(puzzle: number): number[] {
  const random = seeded(puzzle);
  const all = Array.from({ length: TILES }, (_, i) => i);
  let order = shuffled(all, random);
  for (let tries = 0; tries < 50 && givesAway(order); tries++) order = shuffled(all, random);
  return order;
}

export function newState(puzzle: number): GroupsState {
  return { order: startingOrder(puzzle), guesses: [], selected: [] };
}

/** Mixes the tiles still on the board. Tiles already found keep their place at the front. */
export function shuffleState(state: GroupsState, derived: Derived, random: () => number = Math.random): GroupsState {
  const gone = state.order.filter((tile) => derived.found.includes(groupOf(tile)));
  const left = remainingTiles(state, derived);
  let mixed = shuffled(left, random);
  for (let tries = 0; tries < 20 && mixed.every((tile, i) => tile === left[i]) && left.length > 1; tries++) {
    mixed = shuffled(left, random);
  }
  return { ...state, order: [...gone, ...mixed] };
}

// ---- Moves ----

export function toggleTile(state: GroupsState, derived: Derived, tile: number): GroupsState {
  if (derived.status !== 'playing' || !isTile(tile) || derived.found.includes(groupOf(tile))) return state;
  if (state.selected.includes(tile)) return { ...state, selected: state.selected.filter((t) => t !== tile) };
  if (state.selected.length >= GROUP_SIZE) return state;
  return { ...state, selected: [...state.selected, tile] };
}

export function clearSelection(state: GroupsState): GroupsState {
  return state.selected.length === 0 ? state : { ...state, selected: [] };
}

export type Outcome =
  | { kind: 'ignored'; state: GroupsState }
  | { kind: 'short'; state: GroupsState }
  | { kind: 'repeat'; state: GroupsState }
  | { kind: 'found'; state: GroupsState; group: number }
  | { kind: 'one-away'; state: GroupsState }
  | { kind: 'wrong'; state: GroupsState };

/** Checks the picked tiles. A repeated wrong guess is refused and costs nothing. */
export function checkSelection(state: GroupsState, derived: Derived): Outcome {
  if (derived.status !== 'playing') return { kind: 'ignored', state };
  if (state.selected.length !== GROUP_SIZE) return { kind: 'short', state };
  const guess = [...state.selected].sort((a, b) => a - b);
  const key = guess.join(',');
  if (state.guesses.some((earlier) => earlier.join(',') === key)) return { kind: 'repeat', state };
  const next: GroupsState = { ...state, guesses: [...state.guesses, guess], selected: [] };
  const groups = guess.map(groupOf);
  if (groups.every((group) => group === groups[0])) return { kind: 'found', state: next, group: groups[0] };
  const oneAway = [0, 1, 2, 3].some((group) => groups.filter((g) => g === group).length === GROUP_SIZE - 1);
  return { kind: oneAway ? 'one-away' : 'wrong', state: next };
}

// ---- Saved text ----

export function serialize(state: GroupsState): string {
  return JSON.stringify({ v: 1, o: state.order, g: state.guesses, s: state.selected });
}

/** Reads saved text back. Anything damaged or impossible gives null, and the game starts fresh. */
export function parse(text: string | null): GroupsState | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const { v, o, g, s } = raw as { v?: unknown; o?: unknown; g?: unknown; s?: unknown };
  if (v !== 1 || !Array.isArray(o) || !Array.isArray(g) || !Array.isArray(s)) return null;
  if (o.length !== TILES || !o.every(isTile) || new Set(o).size !== TILES) return null;
  if (g.length > 8 || !g.every((guess) => Array.isArray(guess) && guess.every(isTile))) return null;
  if (s.length > GROUP_SIZE || !s.every(isTile) || new Set(s).size !== s.length) return null;
  const state: GroupsState = { order: [...o], guesses: g.map((guess: number[]) => [...guess]), selected: [...s] };
  const derived = derive(state);
  if (!derived) return null;
  if (state.selected.some((tile) => derived.found.includes(groupOf(tile)))) return null;
  if (derived.status !== 'playing' && state.selected.length > 0) return null;
  return state;
}

// ---- Words ----

/** Share squares, easiest group to hardest. */
export const SQUARES = ['🟨', '🟩', '🟦', '🟪'] as const;
export const COLOR_NAMES = ['yellow', 'green', 'blue', 'pink'] as const;
