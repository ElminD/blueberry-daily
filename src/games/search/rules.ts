// The rules of Treat Trail, and the text form of a saved game. No React in here.
import type { TrailDetail } from './score';

export const COLS = 6;
export const ROWS = 8;
export const CELLS = COLS * ROWS;

export interface SearchPuzzle {
  /** The theme, said out loud only at the end. */
  theme: string;
  /** A playful line that does not name the theme. */
  hint: string;
  /** The Big Treat as it is shown, with spaces if it is a phrase. */
  big: string;
  words: string[];
  /** 48 letters, row by row. */
  grid: string;
  /** The cells of each item, in the order it is spelled: the Big Treat first, then the words. */
  paths: number[][];
}

export interface TrailItem {
  /** 0 is the Big Treat. */
  index: number;
  big: boolean;
  /** Letters only. */
  text: string;
  /** As shown: the Big Treat keeps its spaces. */
  label: string;
  path: number[];
}

export function itemsOf(puzzle: SearchPuzzle): TrailItem[] {
  const texts = [puzzle.big, ...puzzle.words];
  return texts.map((label, index) => ({
    index,
    big: index === 0,
    text: label.replace(/[^A-Z]/g, ''),
    label,
    path: puzzle.paths[index],
  }));
}

export interface TrailState {
  /** Items found, in the order she found them. */
  found: number[];
  /** Items sniffed, in the order she asked. */
  sniffs: number[];
}

export const NEW_TRAIL: TrailState = { found: [], sniffs: [] };

export function serialize(state: TrailState): string {
  return JSON.stringify({ f: state.found, s: state.sniffs });
}

/** Reads saved text. Anything damaged or impossible for this many items starts fresh. */
export function parse(text: string | null, itemCount: number): TrailState {
  if (!text) return NEW_TRAIL;
  try {
    const raw = JSON.parse(text) as { f?: unknown; s?: unknown };
    const lists = [raw.f, raw.s].map((list) => {
      if (!Array.isArray(list) || list.length > itemCount) return null;
      if (list.some((n) => typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n >= itemCount)) return null;
      return new Set(list).size === list.length ? (list as number[]) : null;
    });
    if (!lists[0] || !lists[1]) return NEW_TRAIL;
    return { found: lists[0], sniffs: lists[1] };
  } catch {
    return NEW_TRAIL;
  }
}

export function isDone(state: TrailState, itemCount: number): boolean {
  return state.found.length === itemCount;
}

export function detailOf(state: TrailState): TrailDetail {
  return { order: state.found.slice(), sniffs: state.sniffs.slice() };
}

export function rowOf(cell: number): number {
  return Math.floor(cell / COLS);
}

export function colOf(cell: number): number {
  return cell % COLS;
}

/** Next to each other, straight or diagonal, and not the same cell. */
export function adjacent(a: number, b: number): boolean {
  return a !== b && Math.abs(rowOf(a) - rowOf(b)) <= 1 && Math.abs(colOf(a) - colOf(b)) <= 1;
}

export function spell(puzzle: SearchPuzzle, path: readonly number[]): string {
  return path.map((cell) => puzzle.grid[cell]).join('');
}

/** A real path: cells on the board, each used once, each touching the one before. */
export function isTrail(path: readonly number[]): boolean {
  if (new Set(path).size !== path.length) return false;
  for (let i = 0; i < path.length; i++) {
    const cell = path[i];
    if (!Number.isInteger(cell) || cell < 0 || cell >= CELLS) return false;
    if (i && !adjacent(path[i - 1], cell)) return false;
  }
  return true;
}

export type Attempt =
  | { kind: 'short' }
  | { kind: 'miss' }
  | { kind: 'again'; item: TrailItem }
  | { kind: 'found'; item: TrailItem; state: TrailState };

/** Hand in a path. A path that is not on the trail costs nothing. */
export function attempt(puzzle: SearchPuzzle, state: TrailState, path: readonly number[]): Attempt {
  if (path.length < 3) return { kind: 'short' };
  if (!isTrail(path)) return { kind: 'miss' };
  const text = spell(puzzle, path);
  const cells = [...path].sort((a, b) => a - b).join(',');
  const item = itemsOf(puzzle).find(
    (it) => it.text === text && [...it.path].sort((a, b) => a - b).join(',') === cells,
  );
  if (!item) return { kind: 'miss' };
  if (state.found.includes(item.index)) return { kind: 'again', item };
  return { kind: 'found', item, state: { found: [...state.found, item.index], sniffs: state.sniffs } };
}

/** The item a Sniff would light up next: the words first, in their listed order, the Big Treat last. Null when none is left. */
export function nextSniff(puzzle: SearchPuzzle, state: TrailState): number | null {
  const count = puzzle.words.length + 1;
  const order = [...Array.from({ length: count - 1 }, (_, i) => i + 1), 0];
  const pick = order.find((i) => !state.found.includes(i) && !state.sniffs.includes(i));
  return pick === undefined ? null : pick;
}

export function sniff(puzzle: SearchPuzzle, state: TrailState): TrailState | null {
  const pick = nextSniff(puzzle, state);
  return pick === null ? null : { found: state.found, sniffs: [...state.sniffs, pick] };
}
