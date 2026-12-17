// The puzzles of Finish the Line. Puzzle 1 is for Thursday, December 17, 2026. The numbers live in
// puzzles.json, which scripts/games/line/build.mjs writes from the raw copies of each source; every chart
// carries the name and web address of the source it came from.
import data from './puzzles.json';

export interface ChartSource {
  name: string;
  url: string;
}

export interface ChartData {
  id: string;
  /** What sort of data it is: no more than three of a kind in a week. */
  kind: string;
  title: string;
  xLabel: string;
  yLabel: string;
  /** Decimal places to show. */
  dec: number;
  /** Show values with a dollar sign. */
  money: boolean;
  /** Put after each value, such as K for thousands. */
  suffix: string;
  labels: string[];
  values: number[];
  /** How many points are shown before the chart stops. */
  shown: number;
  /** The last period the numbers cover, said plainly. */
  note: string;
  /** What happened, in one sentence. */
  sentence: string;
  /** The last year of the data, or what the normals cover. */
  last: number | string;
  source: ChartSource;
}

export interface LinePuzzle {
  day: number;
  charts: ChartData[];
}

export const PUZZLES: readonly LinePuzzle[] = (data as { puzzles: LinePuzzle[] }).puzzles;

/** Puzzle 1 is the first; past the last they come round again. */
export function puzzleFor(puzzle: number): LinePuzzle {
  const n = PUZZLES.length;
  const index = (((Math.floor(puzzle) - 1) % n) + n) % n;
  return PUZZLES[index];
}
