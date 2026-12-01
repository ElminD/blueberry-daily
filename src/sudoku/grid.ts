// The Sudoku grid model: 81 cells in row order, each 0 (empty) or a digit 1 to 9.
// Pure data and lookups; nothing here knows about React or storage.

export const CELL_COUNT = 81;
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/** 81 numbers in row order (index = row * 9 + column), 0 for an empty cell. */
export type Cells = readonly number[];

export function rowOf(cell: number): number {
  return Math.floor(cell / 9);
}

export function colOf(cell: number): number {
  return cell % 9;
}

export function boxOf(cell: number): number {
  return Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);
}

function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/** The 27 units: 9 rows, then 9 columns, then 9 boxes. Each lists its 9 cells. */
export const UNITS: readonly (readonly number[])[] = [
  ...range(9).map((r) => range(9).map((c) => r * 9 + c)),
  ...range(9).map((c) => range(9).map((r) => r * 9 + c)),
  ...range(9).map((b) => range(81).filter((cell) => boxOf(cell) === b)),
];

/** For each cell, the indexes into UNITS of its row, column and box. */
export const UNITS_OF_CELL: readonly (readonly [number, number, number])[] = range(81).map(
  (cell) => [rowOf(cell), 9 + colOf(cell), 18 + boxOf(cell)] as const,
);

/** For each cell, the 20 other cells that share its row, column or box. */
export const PEERS: readonly (readonly number[])[] = range(81).map((cell) =>
  range(81).filter(
    (other) =>
      other !== cell && (rowOf(other) === rowOf(cell) || colOf(other) === colOf(cell) || boxOf(other) === boxOf(cell)),
  ),
);

/** Reads 81 characters: digits 1 to 9, and 0 or "." for empty. Anything else gives null. */
export function parseGrid(text: string): number[] | null {
  if (typeof text !== 'string' || !/^[0-9.]{81}$/.test(text)) return null;
  return [...text].map((ch) => (ch === '.' ? 0 : Number(ch)));
}

/** Writes cells as 81 characters, with 0 for empty. */
export function formatGrid(cells: Cells): string {
  return cells.map((value) => String(value)).join('');
}

/** How many cells hold a digit. */
export function countFilled(cells: Cells): number {
  return cells.reduce((count, value) => count + (value === 0 ? 0 : 1), 0);
}

/** Every cell whose digit repeats in its row, column or box. Empty cells never conflict. */
export function findConflicts(cells: Cells): Set<number> {
  const conflicts = new Set<number>();
  for (const unit of UNITS) {
    const seen = new Map<number, number[]>();
    for (const cell of unit) {
      const value = cells[cell] ?? 0;
      if (value === 0) continue;
      const list = seen.get(value);
      if (list) list.push(cell);
      else seen.set(value, [cell]);
    }
    for (const list of seen.values()) {
      if (list.length > 1) for (const cell of list) conflicts.add(cell);
    }
  }
  return conflicts;
}

/** True when every cell holds a digit and no unit repeats one: a solved grid. */
export function isSolvedGrid(cells: Cells): boolean {
  return cells.length === CELL_COUNT && cells.every((v) => v >= 1 && v <= 9) && findConflicts(cells).size === 0;
}

/** How many times each digit 1 to 9 appears (index 0 unused). */
export function digitCounts(cells: Cells): number[] {
  const counts = new Array<number>(10).fill(0);
  for (const value of cells) if (value >= 1 && value <= 9) counts[value]! += 1;
  return counts;
}
