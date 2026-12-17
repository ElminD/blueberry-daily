// Cat Senses puzzles: all five rounds are made from the puzzle number, so everyone who plays
// the same number gets the same tests. Nothing here is written by hand.
import type { FruitName } from '../../sprites';

export const PUZZLE_COUNT = 365;

export interface Pt {
  x: number;
  y: number;
}

/** Round 1: treats shown for two seconds. Spots are percentages of the field (0 to 100). */
export interface CountRound {
  count: number;
  fruit: FruitName;
  spots: Pt[];
}

/** Round 2: a toy mouse flies behind the couch. All numbers are in a 100 by 70 room. */
export interface AimRound {
  launchX: number;
  groundY: number;
  couchX: number;
  /** Where it lands, along the floor. The answer. */
  landingX: number;
  /** How high above the floor the arc peaks. */
  apex: number;
}

/** Round 3: a tail at an angle in degrees: 0 points right, 90 straight up, 180 points left. */
export interface AngleRound {
  degrees: number;
}

/** Round 4: milliseconds between paw taps. */
export interface BeatRound {
  interval: number;
}

/** Round 5: an odd-shaped cracker, and a cutting line with normal at `normalDeg`. */
export interface HalveRound {
  polygon: Pt[];
  normalDeg: number;
  /** Where the slider starts, 0 to 1 across the cracker. */
  start: number;
}

export interface Puzzle {
  n: number;
  count: CountRound;
  aim: AimRound;
  angle: AngleRound;
  beat: BeatRound;
  halve: HalveRound;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Walks around 0 to 1 in steps that never land near the last one. */
function spread(n: number, step: number, offset: number): number {
  const v = n * step + offset;
  return v - Math.floor(v);
}

export const COUNT_MIN = 12;
export const COUNT_MAX = 40;
const COUNT_FRUIT: readonly FruitName[] = ['blueberry', 'fig', 'lemon', 'coconut', 'lemon-slice'];

export const ROOM = { w: 100, h: 70 } as const;

export const ANGLE_MIN = 25;
export const ANGLE_MAX = 155;

export const BEAT_MIN = 380;
export const BEAT_MAX = 680;

/** Which puzzle a number plays: 1 to 365, and then it starts over. */
export function wrapPuzzle(n: number): number {
  const k = Math.floor(Number.isFinite(n) ? n : 1);
  return ((((k - 1) % PUZZLE_COUNT) + PUZZLE_COUNT) % PUZZLE_COUNT) + 1;
}

function makeSpots(count: number, rand: () => number): Pt[] {
  const cols = 8;
  const rows = 6;
  const cells: number[] = [];
  for (let i = 0; i < cols * rows; i++) cells.push(i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, count).map((cell) => {
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    return {
      x: round1(((col + 0.5) / cols) * 100 + (rand() - 0.5) * 4),
      y: round1(((row + 0.5) / rows) * 100 + (rand() - 0.5) * 4),
    };
  });
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function makePolygon(rand: () => number): Pt[] {
  const sides = 11 + Math.floor(rand() * 3);
  // A body with one long thin arm and one bite taken out, so the middle of the cracker is not
  // where the fair cut is, and the cut has to be judged by eye.
  const arm = Math.floor(rand() * sides);
  const bite = (arm + 4 + Math.floor(rand() * (sides - 7))) % sides;
  const points: Pt[] = [];
  for (let i = 0; i < sides; i++) {
    const turn = ((i + (rand() - 0.5) * 0.3) / sides) * Math.PI * 2;
    let r = 24 + rand() * 7;
    if (i === arm) r = 44 + rand() * 2;
    else if (i === (arm + 1) % sides || i === (arm + sides - 1) % sides) r = 29 + rand() * 3;
    else if (i === bite) r = 13 + rand() * 3;
    points.push({ x: round1(Math.cos(turn) * r), y: round1(Math.sin(turn) * r) });
  }
  return points;
}

export function puzzleFor(number: number): Puzzle {
  const n = wrapPuzzle(number);
  const rand = mulberry32(n * 7919 + 17);
  const count = COUNT_MIN + (((n - 1) * 10 + 3) % (COUNT_MAX - COUNT_MIN + 1));
  return {
    n,
    count: { count, fruit: COUNT_FRUIT[n % COUNT_FRUIT.length], spots: makeSpots(count, rand) },
    aim: {
      launchX: 8,
      groundY: 60,
      couchX: 54,
      landingX: round1(64 + 28 * spread(n, 0.414214, 0.2)),
      apex: round1(20 + 10 * rand()),
    },
    angle: { degrees: round1(ANGLE_MIN + (ANGLE_MAX - ANGLE_MIN) * spread(n, 0.618034, 0.31)) },
    beat: { interval: Math.round(BEAT_MIN + (BEAT_MAX - BEAT_MIN) * spread(n, 0.732051, 0.4)) },
    halve: {
      polygon: makePolygon(rand),
      normalDeg: round1(180 * spread(n, 0.236068, 0.13)),
      start: n % 2 === 0 ? 0.28 : 0.72,
    },
  };
}

/** Height of the flying mouse above the floor, `u` from 0 (launch) to 1 (landing). */
export function arcHeight(aim: AimRound, u: number): number {
  return 4 * aim.apex * u * (1 - u);
}

/** The mouse's place in the room (y grows downward), `u` from 0 to 1. */
export function arcPoint(aim: AimRound, u: number): Pt {
  const x = aim.launchX + (aim.landingX - aim.launchX) * u;
  return { x, y: aim.groundY - arcHeight(aim, u) };
}

// Halving geometry ---------------------------------------------------------------------------

export function polygonArea(poly: readonly Pt[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** The part of a polygon with `nx*x + ny*y <= c` (or the other side when `keepLow` is false). */
export function clipPolygon(poly: readonly Pt[], nx: number, ny: number, c: number, keepLow: boolean): Pt[] {
  const sign = keepLow ? 1 : -1;
  const d = (p: Pt) => sign * (nx * p.x + ny * p.y - c);
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = d(a);
    const db = d(b);
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const s = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s });
    }
  }
  return out;
}

export function normalOf(halve: HalveRound): Pt {
  const r = (halve.normalDeg * Math.PI) / 180;
  return { x: Math.cos(r), y: Math.sin(r) };
}

/** The slider runs from the cracker's edge on one side (0) to its edge on the other (1). */
export function extentOf(halve: HalveRound): { min: number; max: number } {
  const n = normalOf(halve);
  let min = Infinity;
  let max = -Infinity;
  for (const p of halve.polygon) {
    const v = n.x * p.x + n.y * p.y;
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  return { min, max };
}

export function offsetAt(halve: HalveRound, t: number): number {
  const { min, max } = extentOf(halve);
  return min + (max - min) * t;
}

/** The share of the cracker (0 to 1) on the low side of the line at slider position `t`. */
export function shareAt(halve: HalveRound, t: number): number {
  const n = normalOf(halve);
  const total = polygonArea(halve.polygon);
  const low = clipPolygon(halve.polygon, n.x, n.y, offsetAt(halve, t), true);
  return low.length < 3 ? (t <= 0 ? 0 : 1) : polygonArea(low) / total;
}

/** The one slider position that cuts the cracker into two equal areas. */
export function halvingT(halve: HalveRound): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (shareAt(halve, mid) < 0.5) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
