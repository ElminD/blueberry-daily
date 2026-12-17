// How Four of a Kind is read back and scored. Also runs on the server: see ../types.ts.
import type { GameScore } from '../types';

/** Four mistakes end a play. */
export const MAX_MISTAKES = 4;

/**
 * A finished play. Each row is one guess, oldest first: the true group (0 to 3, easiest to
 * hardest) of each of the four tiles she picked. A row of one repeated number is a group found.
 * When she finds three groups the last one is found for her, as a final row.
 */
export interface GroupsDetail {
  solved: boolean;
  rows: number[][];
}

function isLevel(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 3;
}

function isFound(row: readonly number[]): boolean {
  return row.every((level) => level === row[0]);
}

/** Groups found, counting the last one found for her. */
export function groupsFound(detail: GroupsDetail): number {
  return detail.rows.filter(isFound).length;
}

export function mistakesOf(detail: GroupsDetail): number {
  return detail.rows.filter((row) => !isFound(row)).length;
}

export function readDetail(detail: unknown): GroupsDetail | null {
  if (typeof detail !== 'object' || detail === null) return null;
  const { solved, rows } = detail as { solved?: unknown; rows?: unknown };
  if (typeof solved !== 'boolean' || !Array.isArray(rows) || rows.length < 4 || rows.length > 8) return null;
  const clean: number[][] = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 4 || !row.every(isLevel)) return null;
    clean.push([...row]);
  }

  const foundLevels = new Set<number>();
  let mistakes = 0;
  let wrongAfterThree = false;
  for (const row of clean) {
    if (isFound(row)) {
      if (foundLevels.has(row[0])) return null;
      foundLevels.add(row[0]);
    } else {
      // Tiles of a group already found are gone from the board.
      if (row.some((level) => foundLevels.has(level))) return null;
      // With three found the last group is found for her, so no guess can follow.
      if (foundLevels.size >= 3) wrongAfterThree = true;
      mistakes += 1;
    }
  }
  if (wrongAfterThree) return null;

  const last = clean[clean.length - 1];
  if (solved) {
    if (foundLevels.size !== 4 || mistakes >= MAX_MISTAKES || !isFound(last)) return null;
  } else if (mistakes !== MAX_MISTAKES || foundLevels.size > 2 || isFound(last)) {
    return null;
  }
  return { solved, rows: clean };
}

export const score: GameScore<GroupsDetail> = {
  id: 'groups',
  read: readDetail,
  points: (detail) => (detail.solved ? 100 - 10 * mistakesOf(detail) : 10 * groupsFound(detail)),
};
