// Checks the set of puzzles. Returns the problems found; an empty list means the set is sound.
import type { ChartData, LinePuzzle } from './puzzles';

export const MIN_POINTS = 8;
export const MAX_POINTS = 30;
export const MIN_HIDDEN = 4;
export const MAX_HIDDEN = 15;
export const MAX_OF_A_KIND_PER_WEEK = 3;

function chartProblems(chart: ChartData, where: string): string[] {
  const out: string[] = [];
  const n = chart.values.length;
  if (n < MIN_POINTS || n > MAX_POINTS) out.push(`${where}: ${n} points, need ${MIN_POINTS} to ${MAX_POINTS}`);
  if (chart.labels.length !== n) out.push(`${where}: labels and values differ in length`);
  if (!chart.values.every((v) => typeof v === 'number' && Number.isFinite(v))) out.push(`${where}: a value is not a number`);
  const hidden = n - chart.shown;
  if (!Number.isInteger(chart.shown) || chart.shown < 3 || hidden < MIN_HIDDEN || hidden > MAX_HIDDEN) {
    out.push(`${where}: ${chart.shown} shown and ${hidden} hidden`);
  }
  const range = Math.max(...chart.values) - Math.min(...chart.values);
  if (!(range > 0)) out.push(`${where}: the line is flat`);
  for (const field of ['title', 'xLabel', 'yLabel', 'sentence', 'kind'] as const) {
    if (typeof chart[field] !== 'string' || chart[field].trim() === '') out.push(`${where}: no ${field}`);
  }
  if (chart.sentence.length > 190) out.push(`${where}: sentence is too long`);
  if (/[–—]/.test(chart.sentence)) out.push(`${where}: dash in the sentence`);
  if (!chart.source || chart.source.name.trim() === '') out.push(`${where}: no source name`);
  if (!chart.source || !/^https:\/\/\S+$/.test(chart.source.url)) out.push(`${where}: no source address`);
  if (!Number.isInteger(chart.dec) || chart.dec < 0 || chart.dec > 3) out.push(`${where}: bad decimals`);
  return out;
}

export function validatePuzzles(puzzles: readonly LinePuzzle[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const perWeek = new Map<string, number>();
  puzzles.forEach((puzzle, d) => {
    if (puzzle.day !== d + 1) out.push(`puzzle ${d + 1}: numbered ${puzzle.day}`);
    if (puzzle.charts.length !== 3) out.push(`puzzle ${d + 1}: ${puzzle.charts.length} charts, need 3`);
    puzzle.charts.forEach((chart, c) => {
      out.push(...chartProblems(chart, `puzzle ${d + 1} chart ${c + 1} (${chart.id})`));
      if (seen.has(chart.id)) out.push(`${chart.id}: used twice`);
      seen.add(chart.id);
      const key = `${Math.floor(d / 7)}:${chart.kind}`;
      const count = (perWeek.get(key) ?? 0) + 1;
      perWeek.set(key, count);
      if (count === MAX_OF_A_KIND_PER_WEEK + 1) out.push(`week ${Math.floor(d / 7) + 1}: more than 3 charts of kind ${chart.kind}`);
    });
  });
  return out;
}
