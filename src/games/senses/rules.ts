// Cat Senses rules: how each round is scored, and the text form of a game in progress.
import { halvingT, shareAt, type Puzzle } from './puzzle';

export const ROUNDS = 5;
export type RoundId = 'count' | 'aim' | 'angle' | 'beat' | 'halve';
export const ROUND_IDS: readonly RoundId[] = ['count', 'aim', 'angle', 'beat', 'halve'];

/** How many numbers each round's answer is made of. */
export const ANSWER_LENGTH: readonly number[] = [1, 1, 1, 4, 1];

/** A smooth fall-off: 100 for no error, about 75 to 90 for a careful try, near 0 for a wild one. */
function curve(error: number, scale: number, power: number): number {
  const v = 100 * Math.exp(-Math.pow(Math.max(0, error) / scale, power));
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * Count: the miss as a share of the true count. 5% off is about 91, 10% about 79, 11.5% is 75.
 * Two seconds is too short to count 30 treats one by one, so this is a judgment of amount.
 */
export function scoreCount(guess: number, truth: number): number {
  return curve(Math.abs(guess - truth) / truth, 0.3, 1.3);
}

/** Aim: the miss as a share of the room's width. 5% off is about 85. */
export function scoreAim(x: number, truth: number): number {
  return curve(Math.abs(x - truth) / 100, 0.18, 1.4);
}

/** Angle: degrees off. 3 degrees is about 90, 5 about 80, 6 is 75, 10 about 58. */
export function scoreAngle(degrees: number, truth: number): number {
  return curve(Math.abs(degrees - truth), 16, 1.3);
}

/** Halve: how far one piece is from half. 2 points off is about 87, 3.5 points is 75. */
export function scoreHalve(t: number, puzzle: Puzzle): number {
  return curve(Math.abs(shareAt(puzzle.halve, t) - 0.5), 0.09, 1.3);
}

/** The gaps between taps, in ms. A constant delay between the paw and her first tap is not in them. */
export function gapsOf(taps: readonly number[]): number[] {
  const gaps: number[] = [];
  for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
  return gaps;
}

export function meanGap(taps: readonly number[]): number {
  const gaps = gapsOf(taps);
  return gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
}

/**
 * Beat: only the gaps count. Tempo is how far their average is from the paw's gap; steadiness is how
 * much they wobble around their own average. Both are shares of the paw's gap, so starting late
 * costs nothing. About 5% on both is a 75; 3% on both is an 86.
 */
export function scoreBeat(taps: readonly number[], interval: number): number {
  const gaps = gapsOf(taps);
  if (gaps.length < 1 || gaps.some((g) => !(g > 0))) return 0;
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) * (g - mean), 0) / gaps.length);
  const tempo = Math.abs(mean - interval) / interval;
  const steady = sd / interval;
  const u = Math.sqrt((tempo / 0.2) ** 2 + (steady / 0.15) ** 2);
  return Math.max(0, Math.min(100, Math.round(100 * Math.exp(-Math.pow(u, 1.4)))));
}

/**
 * Adds a tap to a run of taps. A pause longer than two and a half beats starts the run over, so a
 * stray early tap does not spoil the round. `time` is the pointer-down time in ms.
 */
export function addTap(taps: readonly number[], time: number, interval: number): number[] {
  const last = taps[taps.length - 1];
  if (taps.length > 0 && time - last > interval * 2.5) return [time];
  return [...taps, time];
}

/** Taps rewritten as ms since the first one, to save and to draw. */
export function relativeTaps(taps: readonly number[]): number[] {
  return taps.map((t) => Math.round((t - taps[0]) * 10) / 10);
}

export interface RoundOutcome {
  /** 0 to 100. */
  score: number;
  /** One number about her answer for the results screen (see factLine). */
  fact: number;
}

/** What her answer to round `index` is worth. */
export function evaluate(puzzle: Puzzle, index: number, answer: readonly number[]): RoundOutcome {
  switch (index) {
    case 0:
      return { score: scoreCount(answer[0], puzzle.count.count), fact: answer[0] };
    case 1:
      return { score: scoreAim(answer[0], puzzle.aim.landingX), fact: round1(Math.abs(answer[0] - puzzle.aim.landingX)) };
    case 2:
      return {
        score: scoreAngle(answer[0], puzzle.angle.degrees),
        fact: round1(Math.abs(answer[0] - puzzle.angle.degrees)),
      };
    case 3:
      return { score: scoreBeat(answer, puzzle.beat.interval), fact: Math.round(meanGap(answer)) };
    default:
      return { score: scoreHalve(answer[0], puzzle), fact: round1(shareAt(puzzle.halve, answer[0]) * 100) };
  }
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/** The sentence under each round's answer. `fact` is the number from `evaluate`. */
export function factLine(puzzle: Puzzle, index: number, fact: number): string {
  switch (index) {
    case 0:
      return `You said ${fact}. There were ${puzzle.count.count}.`;
    case 1:
      return fact < 1 ? 'Right on the spot.' : `You were ${trim(fact)} percent of the room's width away.`;
    case 2:
      return fact < 0.5 ? 'Right on the angle.' : `You were ${trim(fact)} degrees off.`;
    case 3:
      return `Your taps were ${fact} ms apart. The paw's were ${puzzle.beat.interval}.`;
    default:
      return `Your pieces were ${trim(fact)} and ${trim(100 - fact)} percent. Fair is 50 and 50.`;
  }
}

function trim(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** Where the exact halving line sits, for the reveal. */
export function truthT(puzzle: Puzzle): number {
  return halvingT(puzzle.halve);
}

// A game in progress ----------------------------------------------------------------------------

/** ready: about to start the round. shown: the round was started, whether or not she saw all of it. reveal: answered. */
export type Step = 'ready' | 'shown' | 'reveal';

export interface SensesState {
  /** One answer for each round she has answered. */
  answers: number[][];
  step: Step;
}

export const FRESH_STATE: SensesState = { answers: [], step: 'ready' };

/** Which round the screen is on. */
export function roundOf(state: SensesState): number {
  return state.step === 'reveal' ? state.answers.length - 1 : state.answers.length;
}

export function encodeState(state: SensesState): string {
  return JSON.stringify({ v: 1, a: state.answers, s: state.step });
}

function validAnswer(index: number, a: unknown): a is number[] {
  if (!Array.isArray(a) || a.length !== ANSWER_LENGTH[index]) return false;
  if (!a.every((v) => typeof v === 'number' && Number.isFinite(v))) return false;
  switch (index) {
    case 0:
      return Number.isInteger(a[0]) && a[0] >= 0 && a[0] <= 99;
    case 1:
      return a[0] >= 0 && a[0] <= 100;
    case 2:
      return a[0] >= 0 && a[0] <= 180;
    case 3:
      return a[0] === 0 && a.every((v, i) => v >= 0 && v <= 60000 && (i === 0 || v > a[i - 1]));
    default:
      return a[0] >= 0 && a[0] <= 1;
  }
}

/** Reads saved text back. Null if it is damaged, so the game starts fresh. */
export function decodeState(text: string | null): SensesState | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== 'object' || raw === null) return null;
    const { v, a, s } = raw as { v?: unknown; a?: unknown; s?: unknown };
    if (v !== 1 || !Array.isArray(a) || a.length > ROUNDS) return null;
    if (s !== 'ready' && s !== 'shown' && s !== 'reveal') return null;
    if (!a.every((x, i) => validAnswer(i, x))) return null;
    if (s === 'reveal' && a.length === 0) return null;
    if (s !== 'reveal' && a.length >= ROUNDS) return null;
    return { answers: a as number[][], step: s };
  } catch {
    return null;
  }
}

/** The detail of a finished play, for onFinished. */
export function detailOf(puzzle: Puzzle, answers: readonly number[][]): { scores: number[]; facts: number[] } {
  const scores: number[] = [];
  const facts: number[] = [];
  answers.forEach((answer, i) => {
    const o = evaluate(puzzle, i, answer);
    scores.push(o.score);
    facts.push(o.fact);
  });
  return { scores, facts };
}
