// A human-style solver: it only uses named deductions a person can make, never
// guessing, and reports which ones the puzzle needed. Difficulty is measured
// from that report (see difficulty.ts).
//
// Every technique here is sound, so if this solver fills the whole grid the
// puzzle has exactly one solution.
import { CELL_COUNT, PEERS, UNITS, UNITS_OF_CELL, type Cells } from './grid';
import { ALL_DIGITS_MASK, bitCount } from './solver';

/** The deductions the solver knows, simplest first. */
export const TECHNIQUES = [
  /** A cell with only one digit left. */
  'naked-single',
  /** A digit with only one place left in a row, column or box. */
  'hidden-single',
  /** A digit confined to one row or column inside a box (or to one box inside a row or column). */
  'locked-candidates',
  /** Two cells in a unit that share the same two remaining digits. */
  'naked-pair',
  /** Two digits in a unit that fit only the same two cells. */
  'hidden-pair',
  /** Three cells in a unit whose remaining digits are just three digits between them. */
  'naked-triple',
] as const;

export type Technique = (typeof TECHNIQUES)[number];

export const SINGLES: readonly Technique[] = ['naked-single', 'hidden-single'];

export interface LogicResult {
  /** The grid as far as the techniques got. */
  cells: number[];
  solved: boolean;
  /** Each technique that made progress at least once. */
  used: Set<Technique>;
}

interface Board {
  cells: number[];
  candidates: number[];
}

function place(board: Board, cell: number, digit: number): void {
  board.cells[cell] = digit;
  board.candidates[cell] = 0;
  const bit = 1 << digit;
  for (const peer of PEERS[cell]!) board.candidates[peer]! &= ~bit;
}

/** Removes digits (a mask) from a cell's candidates. True if anything changed. */
function eliminate(board: Board, cell: number, mask: number): boolean {
  const before = board.candidates[cell]!;
  const after = before & ~mask;
  if (after === before) return false;
  board.candidates[cell] = after;
  return true;
}

function nakedSingle(board: Board): boolean {
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    if (board.cells[cell] !== 0) continue;
    const mask = board.candidates[cell]!;
    if (bitCount(mask) === 1) {
      place(board, cell, Math.log2(mask));
      return true;
    }
  }
  return false;
}

function hiddenSingle(board: Board): boolean {
  for (const unit of UNITS) {
    for (let digit = 1; digit <= 9; digit += 1) {
      const bit = 1 << digit;
      let spot = -1;
      let spots = 0;
      for (const cell of unit) {
        if (board.cells[cell] === digit) {
          spots = -1;
          break;
        }
        if (board.cells[cell] === 0 && (board.candidates[cell]! & bit) !== 0) {
          spot = cell;
          spots += 1;
        }
      }
      if (spots === 1) {
        place(board, spot, digit);
        return true;
      }
    }
  }
  return false;
}

/** Empty cells in a unit that may still take a digit. */
function spotsFor(board: Board, unit: readonly number[], digit: number): number[] {
  const bit = 1 << digit;
  return unit.filter((cell) => board.cells[cell] === 0 && (board.candidates[cell]! & bit) !== 0);
}

function lockedCandidates(board: Board): boolean {
  for (let digit = 1; digit <= 9; digit += 1) {
    const bit = 1 << digit;
    // Pointing: within a box, the digit fits only one row (or column); clear it from the rest of that line.
    // Claiming: within a row or column, the digit fits only one box; clear it from the rest of that box.
    for (let unitIndex = 0; unitIndex < 27; unitIndex += 1) {
      const spots = spotsFor(board, UNITS[unitIndex]!, digit);
      if (spots.length < 2) continue;
      const isBox = unitIndex >= 18;
      // The other kinds of unit (row, column, box) all spots share.
      const shared = [0, 1, 2]
        .map((kind) => UNITS_OF_CELL[spots[0]!]![kind]!)
        .filter((other) => other !== unitIndex && spots.every((cell) => UNITS_OF_CELL[cell]!.includes(other)))
        .filter((other) => (isBox ? other < 18 : other >= 18));
      for (const other of shared) {
        let changed = false;
        for (const cell of UNITS[other]!) {
          if (!spots.includes(cell) && board.cells[cell] === 0) changed = eliminate(board, cell, bit) || changed;
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

/** Cells in a unit that are still empty. */
function emptyCells(board: Board, unit: readonly number[]): number[] {
  return unit.filter((cell) => board.cells[cell] === 0);
}

function nakedSubset(board: Board, size: 2 | 3): boolean {
  for (const unit of UNITS) {
    const open = emptyCells(board, unit).filter((cell) => {
      const n = bitCount(board.candidates[cell]!);
      return n >= 2 && n <= size;
    });
    for (const group of combinations(open, size)) {
      const union = group.reduce((mask, cell) => mask | board.candidates[cell]!, 0);
      if (bitCount(union) !== size) continue;
      let changed = false;
      for (const cell of emptyCells(board, unit)) {
        if (!group.includes(cell)) changed = eliminate(board, cell, union) || changed;
      }
      if (changed) return true;
    }
  }
  return false;
}

function hiddenPair(board: Board): boolean {
  for (const unit of UNITS) {
    const spotsByDigit = new Map<number, number[]>();
    for (let digit = 1; digit <= 9; digit += 1) {
      const spots = spotsFor(board, unit, digit);
      if (spots.length === 2) spotsByDigit.set(digit, spots);
    }
    const digits = [...spotsByDigit.keys()];
    for (const [a, b] of combinations(digits, 2) as [number, number][]) {
      const spotsA = spotsByDigit.get(a)!;
      const spotsB = spotsByDigit.get(b)!;
      if (spotsA[0] !== spotsB[0] || spotsA[1] !== spotsB[1]) continue;
      const keep = (1 << a) | (1 << b);
      let changed = false;
      for (const cell of spotsA) changed = eliminate(board, cell, ALL_DIGITS_MASK & ~keep) || changed;
      if (changed) return true;
    }
  }
  return false;
}

function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  const result: T[][] = [];
  items.forEach((item, index) => {
    for (const rest of combinations(items.slice(index + 1), size - 1)) result.push([item, ...rest]);
  });
  return result;
}

const STEPS: Readonly<Record<Technique, (board: Board) => boolean>> = {
  'naked-single': nakedSingle,
  'hidden-single': hiddenSingle,
  'locked-candidates': lockedCandidates,
  'naked-pair': (board) => nakedSubset(board, 2),
  'hidden-pair': hiddenPair,
  'naked-triple': (board) => nakedSubset(board, 3),
};

function startBoard(cells: Cells): Board | null {
  const board: Board = { cells: new Array<number>(CELL_COUNT).fill(0), candidates: new Array<number>(CELL_COUNT).fill(ALL_DIGITS_MASK) };
  for (let cell = 0; cell < CELL_COUNT; cell += 1) {
    const digit = cells[cell] ?? 0;
    if (digit === 0) continue;
    if ((board.candidates[cell]! & (1 << digit)) === 0) return null;
    place(board, cell, digit);
  }
  return board;
}

/**
 * Solves as far as the allowed techniques reach, always trying the simplest
 * one first, and notes which techniques it needed.
 */
export function solveLogically(cells: Cells, allowed: readonly Technique[] = TECHNIQUES): LogicResult {
  const board = startBoard(cells);
  const used = new Set<Technique>();
  if (!board) return { cells: [...cells], solved: false, used };
  const order = TECHNIQUES.filter((technique) => allowed.includes(technique));

  for (;;) {
    // A dead end (an empty cell with no digits left) means the grid has no solution.
    if (board.cells.some((digit, cell) => digit === 0 && board.candidates[cell] === 0)) break;
    if (board.cells.every((digit) => digit !== 0)) break;
    const technique = order.find((name) => STEPS[name](board));
    if (!technique) break;
    used.add(technique);
  }
  return { cells: board.cells, solved: board.cells.every((digit) => digit !== 0), used };
}
