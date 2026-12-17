// The rules of Finish the Line, with no screens in them: the shape of each chart, how a line she draws
// is scored against the real one, and the text form of a half-played day.
import type { ChartData, LinePuzzle } from './puzzles';
import { CHARTS_PER_DAY, type LineDetail } from './score';

/**
 * How forgiving the score is. Her score is 100 * exp(-miss / SCORE_SCALE), where "miss" is the average
 * distance between her line and the real one as a share of the height of the chart. A flat line from
 * the cut usually misses by about a seventh, which earns around 50; a miss of 7 percent earns 70, and a near
 * perfect line earns 90 or more.
 */
export const SCORE_SCALE = 0.2;

/** Steps in the height of the chart for one press of the up or down button. */
export const STEPS_PER_CHART = 40;

export interface Domain {
  lo: number;
  hi: number;
  step: number;
}

function niceStep(rough: number): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  return nice * power;
}

/** Room left above and below the lines, as a share of what they span. */
export const DOMAIN_PAD = 0.15;

/**
 * The up and down limits of a chart's side axis. They must not give the answer away: if the hidden part
 * goes past what is shown, the axis grows by the same amount above and below, so the shown line sits in
 * the middle and the edges say nothing about which way it goes.
 */
export function domainOf(chart: Pick<ChartData, 'values' | 'shown'>): Domain {
  const shown = chart.values.slice(0, chart.shown);
  const rest = chart.values.slice(chart.shown);
  const shownMin = Math.min(...shown);
  const shownMax = Math.max(...shown);
  const reach = rest.length ? Math.max(0, Math.max(...rest) - shownMax, shownMin - Math.min(...rest)) : 0;
  const min = shownMin - reach;
  const max = shownMax + reach;
  const range = max - min || Math.abs(max) || 1;
  let lo = min - range * DOMAIN_PAD;
  const hi0 = max + range * DOMAIN_PAD;
  if (Math.min(...chart.values) >= 0 && lo < 0) lo = 0;
  const step = niceStep((hi0 - lo) / 5);
  const niceLo = Math.floor(lo / step + 1e-9) * step;
  const niceHi = Math.ceil(hi0 / step - 1e-9) * step;
  return { lo: niceLo, hi: niceHi, step };
}

export function hiddenCount(chart: ChartData): number {
  return chart.values.length - chart.shown;
}

export function hiddenValues(chart: ChartData): number[] {
  return chart.values.slice(chart.shown);
}

/** 0 to 100: how close her points are to the real ones. */
export function chartScore(chart: ChartData, drawn: readonly number[]): number {
  const real = hiddenValues(chart);
  const { lo, hi } = domainOf(chart);
  let total = 0;
  for (let i = 0; i < real.length; i++) total += Math.abs(real[i] - drawn[i]);
  const miss = total / real.length / (hi - lo);
  return Math.max(0, Math.min(100, Math.round(100 * Math.exp(-miss / SCORE_SCALE))));
}

/** The score of drawing a flat line from the cut. */
export function flatScore(chart: ChartData): number {
  const last = chart.values[chart.shown - 1];
  return chartScore(chart, hiddenValues(chart).map(() => last));
}

export function bandOfMark(mark: number): 'low' | 'good' | 'great' {
  return mark >= 80 ? 'great' : mark >= 50 ? 'good' : 'low';
}

// ---- A day in progress.

export interface LineState {
  /** Which chart she is on, 0 to 2. */
  at: number;
  /** For each chart, the value she gave each hidden point, or null where none is drawn yet. */
  drawn: (number | null)[][];
  /** For each chart, whether Check was pressed. */
  checked: boolean[];
  /** She pressed See results. */
  done: boolean;
}

export function emptyState(puzzle: LinePuzzle): LineState {
  return {
    at: 0,
    drawn: puzzle.charts.map((chart) => Array.from({ length: hiddenCount(chart) }, () => null)),
    checked: puzzle.charts.map(() => false),
    done: false,
  };
}

export function encode(state: LineState): string {
  return JSON.stringify({ v: 1, a: state.at, d: state.drawn, k: state.checked.map((c) => (c ? 1 : 0)), f: state.done ? 1 : 0 });
}

/** Reads saved text back. Damaged or mismatched text gives null, and she starts fresh. */
export function decode(text: string | null, puzzle: LinePuzzle): LineState | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const { v, a, d, k, f } = raw as Record<string, unknown>;
  if (v !== 1 || typeof a !== 'number' || !Number.isInteger(a) || a < 0 || a >= CHARTS_PER_DAY) return null;
  if (!Array.isArray(d) || d.length !== CHARTS_PER_DAY || !Array.isArray(k) || k.length !== CHARTS_PER_DAY) return null;
  const drawn: (number | null)[][] = [];
  const checked: boolean[] = [];
  for (let c = 0; c < CHARTS_PER_DAY; c++) {
    const chart = puzzle.charts[c];
    const row: unknown = d[c];
    if (!Array.isArray(row) || row.length !== hiddenCount(chart)) return null;
    const { lo, hi } = domainOf(chart);
    const clean: (number | null)[] = [];
    for (const value of row) {
      if (value === null) clean.push(null);
      else if (typeof value === 'number' && Number.isFinite(value) && value >= lo && value <= hi) clean.push(value);
      else return null;
    }
    if (k[c] !== 0 && k[c] !== 1) return null;
    if (k[c] === 1 && clean.some((value) => value === null)) return null;
    drawn.push(clean);
    checked.push(k[c] === 1);
  }
  if (f !== 0 && f !== 1) return null;
  // She cannot be past a chart she has not checked.
  for (let c = 0; c < a; c++) if (!checked[c]) return null;
  if (f === 1 && !checked.every(Boolean)) return null;
  return { at: a, drawn, checked, done: f === 1 };
}

function withDrawn(state: LineState, chartIndex: number, row: (number | null)[]): LineState {
  return { ...state, drawn: state.drawn.map((old, i) => (i === chartIndex ? row : old)) };
}

export function clamp(value: number, chart: ChartData): number {
  const { lo, hi } = domainOf(chart);
  return Math.min(hi, Math.max(lo, value));
}

/**
 * Draw from one hidden point to another in a straight run, as a finger sweeping across does. `fromIndex`
 * and `fromValue` are where the finger was a moment ago, or null at the start of a stroke.
 */
export function drawRun(
  state: LineState,
  chartIndex: number,
  chart: ChartData,
  toIndex: number,
  toValue: number,
  start: { index: number; value: number } | null,
): LineState {
  let from = start;
  if (state.checked[chartIndex]) return state;
  const row = [...state.drawn[chartIndex]];
  const end = Math.max(0, Math.min(row.length - 1, toIndex));
  const value = clamp(toValue, chart);
  // A stroke that starts part way across joins on from the last point shown, so no gap is left behind it.
  if (!from && end > 0 && row.slice(0, end).every((v) => v === null)) {
    from = { index: -1, value: chart.values[chart.shown - 1] };
  }
  if (!from || from.index === end) {
    row[end] = value;
  } else {
    const a = from.index;
    const step = end > a ? 1 : -1;
    for (let i = a; i !== end + step; i += step) {
      if (i < 0) continue;
      const t = (i - a) / (end - a);
      row[i] = from.value + (value - from.value) * t;
    }
  }
  return withDrawn(state, chartIndex, row);
}

/** Moves one point up or down by a step. A point not drawn yet starts from the one before it. */
export function nudge(state: LineState, chartIndex: number, chart: ChartData, hiddenIndex: number, direction: 1 | -1): LineState {
  if (state.checked[chartIndex]) return state;
  const row = [...state.drawn[chartIndex]];
  const { lo, hi } = domainOf(chart);
  const unit = (hi - lo) / STEPS_PER_CHART;
  let base = row[hiddenIndex];
  if (base === null) {
    const before = hiddenIndex > 0 ? row[hiddenIndex - 1] : null;
    base = before ?? chart.values[chart.shown - 1];
  }
  row[hiddenIndex] = clamp(base + direction * unit, chart);
  return withDrawn(state, chartIndex, row);
}

/** A flat line from the last point shown. */
export function flatLine(state: LineState, chartIndex: number, chart: ChartData): LineState {
  if (state.checked[chartIndex]) return state;
  const last = chart.values[chart.shown - 1];
  return withDrawn(state, chartIndex, state.drawn[chartIndex].map(() => last));
}

export function clearChart(state: LineState, chartIndex: number): LineState {
  if (state.checked[chartIndex]) return state;
  return withDrawn(state, chartIndex, state.drawn[chartIndex].map(() => null));
}

export function isComplete(state: LineState, chartIndex: number): boolean {
  return state.drawn[chartIndex].every((value) => value !== null);
}

export function drawnCount(state: LineState, chartIndex: number): number {
  return state.drawn[chartIndex].filter((value) => value !== null).length;
}

export function markOf(state: LineState, chartIndex: number, chart: ChartData): number {
  return chartScore(chart, state.drawn[chartIndex].map((value) => value ?? 0));
}

/** Check: only once every point is drawn. */
export function check(state: LineState, chartIndex: number): LineState {
  if (state.checked[chartIndex] || !isComplete(state, chartIndex)) return state;
  return { ...state, checked: state.checked.map((c, i) => (i === chartIndex ? true : c)) };
}

/** Onward from a checked chart. */
export function advance(state: LineState): LineState {
  if (!state.checked[state.at]) return state;
  if (state.at < CHARTS_PER_DAY - 1) return { ...state, at: state.at + 1 };
  return { ...state, done: true };
}

export function detailOf(state: LineState, puzzle: LinePuzzle): LineDetail | null {
  if (!state.checked.every(Boolean)) return null;
  return { marks: puzzle.charts.map((chart, i) => markOf(state, i, chart)) };
}

// ---- Words for values.

function group(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatNumber(value: number, dec: number): string {
  const fixed = Math.abs(value).toFixed(dec);
  const [whole, fraction] = fixed.split('.');
  return `${value < 0 ? '-' : ''}${group(whole)}${fraction ? `.${fraction}` : ''}`;
}

export function formatValue(chart: ChartData, value: number): string {
  const text = formatNumber(value, chart.dec);
  return `${chart.money ? "$" : ""}${text}${chart.suffix}`;
}

/** Side-axis labels need fewer places than a point does. */
export function tickText(chart: ChartData, value: number, step: number): string {
  // As many places as the step needs: 2.5 shows one, 0.25 shows two.
  let dec = 0;
  while (dec < 3 && Math.abs(step * 10 ** dec - Math.round(step * 10 ** dec)) > 1e-6) dec++;
  const text = formatNumber(value, dec);
  return `${chart.money ? "$" : ""}${text}${chart.suffix}`;
}

export function ticksOf(domain: Domain): number[] {
  const out: number[] = [];
  const count = Math.round((domain.hi - domain.lo) / domain.step);
  for (let i = 0; i <= count; i++) out.push(Math.round((domain.lo + i * domain.step) / domain.step) * domain.step);
  return out;
}
