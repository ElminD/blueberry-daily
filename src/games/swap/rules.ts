// Rules for Word Lattice: pure functions, nothing here touches the screen or storage.
//
// The board is a 5x5 square with holes where row 2 or 4 meets column 2 or 4, so 21 tiles are
// left. Rows 1, 3, 5 and columns 1, 3, 5 are five-letter words. Tiles are numbered 0 to 20 in
// reading order, and a grid is a 21-letter lower-case string.

export const SIZE = 5;
export const TILE_COUNT = 21;
export const MAX_SWAPS = 15;
/** Every puzzle can be solved in exactly this many swaps. */
export const PAR_SWAPS = 10;
export const WORD_COUNT = 6;

/** Row and column of each tile, in reading order. */
export const CELLS: ReadonlyArray<readonly [number, number]> = (() => {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (r % 2 === 1 && c % 2 === 1) continue;
      cells.push([r, c]);
    }
  }
  return cells;
})();

const INDEX_AT = new Map<number, number>(CELLS.map(([r, c], i) => [r * SIZE + c, i]));

/** The tile at a row and column (0 to 4), or -1 for a hole. */
export function tileAt(row: number, col: number): number {
  return INDEX_AT.get(row * SIZE + col) ?? -1;
}

/** The six words as lists of five tile numbers: three across, then three down. */
export const LINES: ReadonlyArray<readonly number[]> = (() => {
  const lines: number[][] = [];
  for (const r of [0, 2, 4]) lines.push([0, 1, 2, 3, 4].map((c) => tileAt(r, c)));
  for (const c of [0, 2, 4]) lines.push([0, 1, 2, 3, 4].map((r) => tileAt(r, c)));
  return lines;
})();

/** The lines each tile belongs to: one, or two at a crossing. */
export const LINES_OF: ReadonlyArray<readonly number[]> = CELLS.map((_, i) =>
  LINES.flatMap((line, n) => (line.includes(i) ? [n] : [])),
);

/** The grid turned on its diagonal: across words become down words. */
export function transpose(grid: string): string {
  const out: string[] = [];
  for (const [r, c] of CELLS) out.push(grid[tileAt(c, r)]);
  return out.join('');
}

export function wordsOf(grid: string): string[] {
  return LINES.map((line) => line.map((i) => grid[i]).join(''));
}

/** Letters are 21 lower-case a-z. */
export function isGridText(text: unknown): text is string {
  return typeof text === 'string' && /^[a-z]{21}$/.test(text);
}

export function sameLetters(a: string, b: string): boolean {
  return [...a].sort().join('') === [...b].sort().join('');
}

/**
 * The fewest swaps of two tiles that turn `from` into `to`, repeated letters included.
 *
 * Each misplaced tile is an edge from its letter to the letter its place needs. The edges form
 * a graph where every letter has as many edges coming in as going out, and a set of tiles that
 * can all be put right by passing tiles around in a circle is a cycle in that graph. A cycle of
 * k tiles takes k - 1 swaps, so the answer is (misplaced tiles) - (the most cycles the edges
 * can be split into). Which equal letters are matched together is the choice that decides it,
 * so this tries every cycle through the lowest letter that still has an edge, and remembers
 * every leftover graph it has already solved.
 */
export function minSwaps(from: string, to: string): number {
  if (from.length !== to.length || !sameLetters(from, to)) throw new Error('Not the same letters');
  const edges = new Map<number, number>();
  let misplaced = 0;
  for (let i = 0; i < from.length; i++) {
    if (from[i] === to[i]) continue;
    const key = (from.charCodeAt(i) - 97) * 26 + (to.charCodeAt(i) - 97);
    edges.set(key, (edges.get(key) ?? 0) + 1);
    misplaced++;
  }
  // count[u * 26 + v] is how many tiles hold letter u in a place that needs letter v.
  const count = new Int8Array(26 * 26);
  for (const [key, n] of edges) count[key] = n;
  const memo = new Map<string, number>();

  function maxCycles(left: number): number {
    if (left === 0) return 0;
    let key = '';
    for (let k = 0; k < count.length; k++) if (count[k] > 0) key += `${k}:${count[k]},`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let start = 0;
    while (start < 26 && !hasOut(start)) start++;
    let best = 0;
    const onPath = new Array<boolean>(26).fill(false);
    const path: number[] = [];

    // Walk from `start` along edges that are left, never visiting a letter twice, and each
    // time the walk can step back to `start`, take that cycle out and solve what remains.
    function walk(u: number): void {
      for (let v = 0; v < 26; v++) {
        if (count[u * 26 + v] === 0) continue;
        if (v === start) {
          const used = [...path, u];
          for (let k = 0; k < used.length; k++) count[used[k] * 26 + (k + 1 < used.length ? used[k + 1] : start)]--;
          const total = 1 + maxCycles(left - used.length);
          for (let k = 0; k < used.length; k++) count[used[k] * 26 + (k + 1 < used.length ? used[k + 1] : start)]++;
          if (total > best) best = total;
        } else if (!onPath[v]) {
          onPath[v] = true;
          path.push(u);
          walk(v);
          path.pop();
          onPath[v] = false;
        }
      }
    }

    onPath[start] = true;
    walk(start);
    memo.set(key, best);
    return best;
  }

  function hasOut(u: number): boolean {
    for (let v = 0; v < 26; v++) if (count[u * 26 + v] > 0) return true;
    return false;
  }

  return misplaced - maxCycles(misplaced);
}

/** How a tile compares with the solution. */
export type TileMark = 'right' | 'elsewhere' | 'absent';

/**
 * Marks the five letters of one word the usual way: exact matches first, then a wrong-place
 * letter is "elsewhere" only while the word still has an unmatched copy of it.
 */
function markLine(current: readonly string[], target: readonly string[]): TileMark[] {
  const marks: TileMark[] = current.map(() => 'absent');
  const spare = new Map<string, number>();
  for (let i = 0; i < current.length; i++) {
    if (current[i] === target[i]) marks[i] = 'right';
    else spare.set(target[i], (spare.get(target[i]) ?? 0) + 1);
  }
  for (let i = 0; i < current.length; i++) {
    if (marks[i] === 'right') continue;
    const n = spare.get(current[i]) ?? 0;
    if (n > 0) {
      marks[i] = 'elsewhere';
      spare.set(current[i], n - 1);
    }
  }
  return marks;
}

/**
 * The mark of every tile. Each word is marked on its own. A tile at a crossing is right if it
 * is in its place, "elsewhere" if either of its two words wants that letter somewhere else,
 * and absent only when neither does.
 */
export function tileMarks(grid: string, solution: string): TileMark[] {
  const result: TileMark[] = CELLS.map((_, i) => (grid[i] === solution[i] ? 'right' : 'absent'));
  for (const line of LINES) {
    const marks = markLine(
      line.map((i) => grid[i]),
      line.map((i) => solution[i]),
    );
    line.forEach((tile, k) => {
      if (result[tile] === 'absent' && marks[k] === 'elsewhere') result[tile] = 'elsewhere';
    });
  }
  return result;
}

/** How many of the six words are completely right. */
export function wordsRight(grid: string, solution: string): number {
  return LINES.filter((line) => line.every((i) => grid[i] === solution[i])).length;
}

export interface SwapState {
  /** The letters now on the board. */
  readonly grid: string;
  readonly swaps: number;
  /** For each tile, the swap on which it became right (0 if it began right), or -1. */
  readonly locks: readonly number[];
}

export type SwapStatus = 'playing' | 'won' | 'lost';

export function newState(start: string, solution: string): SwapState {
  return {
    grid: start,
    swaps: 0,
    locks: CELLS.map((_, i) => (start[i] === solution[i] ? 0 : -1)),
  };
}

export function statusOf(state: SwapState, solution: string): SwapStatus {
  if (state.grid === solution) return 'won';
  return state.swaps >= MAX_SWAPS ? 'lost' : 'playing';
}

export function swapsLeft(state: SwapState): number {
  return Math.max(0, MAX_SWAPS - state.swaps);
}

export type SwapRefusal = 'finished' | 'same-tile' | 'locked' | 'same-letter';

export type SwapOutcome = { ok: true; state: SwapState } | { ok: false; reason: SwapRefusal };

/** A tile that is in its place stays there. */
export function isLocked(state: SwapState, solution: string, tile: number): boolean {
  return state.grid[tile] === solution[tile];
}

export function swapTiles(state: SwapState, solution: string, a: number, b: number): SwapOutcome {
  if (statusOf(state, solution) !== 'playing') return { ok: false, reason: 'finished' };
  if (a === b) return { ok: false, reason: 'same-tile' };
  if (isLocked(state, solution, a) || isLocked(state, solution, b)) return { ok: false, reason: 'locked' };
  if (state.grid[a] === state.grid[b]) return { ok: false, reason: 'same-letter' };
  const letters = [...state.grid];
  [letters[a], letters[b]] = [letters[b], letters[a]];
  const grid = letters.join('');
  const swaps = state.swaps + 1;
  const locks = state.locks.slice();
  for (const tile of [a, b]) if (grid[tile] === solution[tile]) locks[tile] = swaps;
  return { ok: true, state: { grid, swaps, locks } };
}

/** What a finished play keeps: the plain JSON that is scored, shown and shared. */
export interface SwapDetail {
  solved: boolean;
  /** Swaps used, 0 to 15. */
  swaps: number;
  /** Words that are completely right at the end, 0 to 6. */
  words: number;
  /** For each of the 21 tiles, the swap it became right on (0 = from the start), or -1. */
  locks: number[];
}

export function detailOf(state: SwapState, solution: string): SwapDetail {
  return {
    solved: state.grid === solution,
    swaps: state.swaps,
    words: wordsRight(state.grid, solution),
    locks: state.locks.slice(),
  };
}

// The saved text of a game: "1:grid:swaps:locks", where each lock is a hex digit or a dot.

export function serialize(state: SwapState): string {
  const locks = state.locks.map((n) => (n < 0 ? '.' : n.toString(16))).join('');
  return `1:${state.grid}:${state.swaps}:${locks}`;
}

/** Reads saved text back. Null if it is damaged, belongs to another puzzle, or could not have happened. */
export function parse(text: string | null, start: string, solution: string): SwapState | null {
  if (!text) return null;
  const match = /^1:([a-z]{21}):(\d{1,2}):([0-9a-f.]{21})$/.exec(text);
  if (!match) return null;
  const grid = match[1];
  const swaps = Number(match[2]);
  if (swaps > MAX_SWAPS || !sameLetters(grid, solution)) return null;
  const locks: number[] = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    const ch = match[3][i];
    const right = grid[i] === solution[i];
    if ((ch === '.') === right) return null;
    const n = ch === '.' ? -1 : parseInt(ch, 16);
    if (n > swaps || (n === 0) !== (start[i] === solution[i])) return null;
    locks.push(n);
  }
  // Moving tiles around takes at least this many swaps, so fewer is impossible.
  if (swaps < minSwaps(start, grid)) return null;
  return { grid, swaps, locks };
}
