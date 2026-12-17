// The rules of Quick Ten and the text form of a saved game. No React in here.

export const QUESTIONS = 10;
export const SECONDS = 10;
export const LIMIT_MS = SECONDS * 1000;

/** One character per question: M missed (time ran out), W wrong, 1 to 3 right with that speed bonus. */
export type Mark = 'M' | 'W' | '1' | '2' | '3';

/** Seconds of speed bonus: 3 in the first 4 seconds, 2 up to 7, then 1. */
export function speedBonus(elapsedMs: number): 1 | 2 | 3 {
  if (elapsedMs <= 4000) return 3;
  if (elapsedMs <= 7000) return 2;
  return 1;
}

export function pointsOfMark(mark: Mark): number {
  return mark === 'M' || mark === 'W' ? 0 : 7 + Number(mark);
}

export function pointsOfMarks(marks: string): number {
  let total = 0;
  for (const ch of marks) total += pointsOfMark(ch as Mark);
  return total;
}

export function isMarks(text: unknown): text is string {
  return typeof text === 'string' && /^[MW123]{10}$/.test(text);
}

export function rightCount(marks: string): number {
  let n = 0;
  for (const ch of marks) if (ch === '1' || ch === '2' || ch === '3') n += 1;
  return n;
}

/**
 * Where she is. `index` is the question on screen (10 means finished). `start` is when its clock began,
 * in epoch milliseconds, or 0 before Start is pressed. `marks` holds one character for every question
 * already answered, including this one once it is answered. `pick` is her choice for this question
 * (0 to 3), or -1 when time ran out.
 */
export interface QuickState {
  index: number;
  start: number;
  marks: string;
  pick: number | null;
}

export const NEW_STATE: QuickState = { index: 0, start: 0, marks: '', pick: null };

export type Phase = 'intro' | 'asking' | 'answered' | 'done';

export function phaseOf(state: QuickState): Phase {
  if (state.index >= QUESTIONS) return 'done';
  if (state.marks.length > state.index) return 'answered';
  return state.start === 0 ? 'intro' : 'asking';
}

export function begin(state: QuickState, now: number): QuickState {
  return phaseOf(state) === 'intro' ? { ...state, start: now } : state;
}

/** Milliseconds left on the question, never below 0. */
export function msLeft(state: QuickState, now: number): number {
  if (phaseOf(state) !== 'asking') return 0;
  return Math.max(0, Math.min(LIMIT_MS, state.start + LIMIT_MS - now));
}

/** Locks a choice. A tap after the deadline counts as missed. */
export function choose(state: QuickState, choice: number, answer: number, now: number): QuickState {
  if (phaseOf(state) !== 'asking') return state;
  const elapsed = Math.max(0, now - state.start);
  if (elapsed >= LIMIT_MS) return { ...state, marks: state.marks + 'M', pick: -1 };
  const mark = choice === answer ? String(speedBonus(elapsed)) : 'W';
  return { ...state, marks: state.marks + mark, pick: choice };
}

/** Marks a question missed once its time has run out, which also happens while the app was closed. */
export function expire(state: QuickState, now: number): QuickState {
  if (phaseOf(state) !== 'asking' || now < state.start + LIMIT_MS) return state;
  return { ...state, marks: state.marks + 'M', pick: -1 };
}

/** Moves to the next question and starts its clock, or to the end after the tenth. */
export function next(state: QuickState, now: number): QuickState {
  if (phaseOf(state) !== 'answered') return state;
  const index = state.index + 1;
  return { index, start: index >= QUESTIONS ? 0 : now, marks: state.marks, pick: null };
}

export function serialize(state: QuickState): string {
  return JSON.stringify({ v: 1, i: state.index, s: state.start, m: state.marks, p: state.pick });
}

/** Damaged or impossible text gives a fresh start. */
export function parse(text: string | null): QuickState {
  if (!text) return NEW_STATE;
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    if (raw === null || typeof raw !== 'object' || raw.v !== 1) return NEW_STATE;
    const { i, s, m, p } = raw;
    if (typeof i !== 'number' || !Number.isInteger(i) || i < 0 || i > QUESTIONS) return NEW_STATE;
    if (typeof s !== 'number' || !Number.isFinite(s) || s < 0) return NEW_STATE;
    if (typeof m !== 'string' || !/^[MW123]*$/.test(m)) return NEW_STATE;
    if (m.length !== i && m.length !== i + 1) return NEW_STATE;
    if (m.length > QUESTIONS) return NEW_STATE;
    const answered = m.length === i + 1;
    if (answered) {
      if (typeof p !== 'number' || !Number.isInteger(p) || p < -1 || p > 3) return NEW_STATE;
      if (p === -1 !== (m[i] === 'M')) return NEW_STATE;
    } else if (p !== null) {
      return NEW_STATE;
    }
    if (i === QUESTIONS && !answered && m.length !== QUESTIONS) return NEW_STATE;
    if (!answered && i > 0 && i < QUESTIONS && s === 0) return NEW_STATE;
    if (i === QUESTIONS && s !== 0) return NEW_STATE;
    return { index: i, start: s, marks: m, pick: answered ? (p as number) : null };
  } catch {
    return NEW_STATE;
  }
}

export function label(marks: string): string {
  return `${rightCount(marks)} of 10`;
}

export function shareSquares(marks: string): string {
  return [...marks].map((ch) => (ch === 'M' ? '\u2B1B' : ch === 'W' ? '\u{1F7E5}' : '\u{1F7E9}')).join('');
}
