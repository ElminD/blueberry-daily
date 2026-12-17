// The rules of First Notes and the text form of a saved game. No React, no sound, no puzzles.
import { MAX_TRIES, NOTE_COUNTS, isMarks, type TuneDetail } from './score';

/** One try: a wrong guess, a skip (more notes please), or the right guess. */
export type Entry =
  | { kind: 'miss'; id: string }
  | { kind: 'skip' }
  | { kind: 'win'; id: string };

export interface TuneState {
  entries: readonly Entry[];
}

export const NEW_STATE: TuneState = { entries: [] };

export type Status = 'playing' | 'won' | 'lost';

export function statusOf(state: TuneState): Status {
  const last = state.entries[state.entries.length - 1];
  if (last && last.kind === 'win') return 'won';
  return state.entries.length >= MAX_TRIES ? 'lost' : 'playing';
}

/** Which try she is on, 0 to 5. After the game ends it stays on the last one used. */
export function tryIndex(state: TuneState): number {
  return Math.min(state.entries.length, MAX_TRIES - 1);
}

/** How many notes the current try plays. */
export function notesNow(state: TuneState): number {
  return NOTE_COUNTS[tryIndex(state)];
}

/** Ids she has already guessed wrong. */
export function missedIds(state: TuneState): string[] {
  return state.entries.flatMap((e) => (e.kind === 'miss' ? [e.id] : []));
}

export type GuessOutcome =
  | { ok: true; state: TuneState; right: boolean }
  | { ok: false; reason: 'over' | 'repeat' };

/** She picked a name from the list. A name she has already tried is refused and costs nothing. */
export function guess(state: TuneState, answerId: string, id: string): GuessOutcome {
  if (statusOf(state) !== 'playing') return { ok: false, reason: 'over' };
  if (missedIds(state).includes(id)) return { ok: false, reason: 'repeat' };
  const right = id === answerId;
  const entry: Entry = right ? { kind: 'win', id } : { kind: 'miss', id };
  return { ok: true, state: { entries: [...state.entries, entry] }, right };
}

/** She asked to hear more. Skipping on the last try ends the game. */
export function skip(state: TuneState): TuneState | null {
  if (statusOf(state) !== 'playing') return null;
  return { entries: [...state.entries, { kind: 'skip' }] };
}

/** The detail to hand to onFinished, or null while the game is still going. */
export function detailOf(state: TuneState): TuneDetail | null {
  if (statusOf(state) === 'playing') return null;
  const marks = state.entries.map((e) => (e.kind === 'win' ? 'w' : e.kind === 'miss' ? 'm' : 's')).join('');
  return isMarks(marks) ? { marks } : null;
}

const ID = /^[a-z0-9-]{1,40}$/;

/** "t1:mfoo;s;wbar": one entry per try, m and w followed by the tune's id, s for a skip. */
export function serialize(state: TuneState): string {
  const parts = state.entries.map((e) => (e.kind === 'skip' ? 's' : `${e.kind === 'win' ? 'w' : 'm'}${e.id}`));
  return `t1:${parts.join(';')}`;
}

/** Reads a saved game back. Anything damaged or impossible gives null, and the game starts fresh. */
export function parse(text: string | null, isKnownId: (id: string) => boolean = () => true): TuneState | null {
  if (text === null || !text.startsWith('t1:')) return null;
  const body = text.slice(3);
  const parts = body === '' ? [] : body.split(';');
  if (parts.length > MAX_TRIES) return null;
  const entries: Entry[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (part === 's') {
      entries.push({ kind: 'skip' });
      continue;
    }
    const kind = part[0];
    const id = part.slice(1);
    if ((kind !== 'm' && kind !== 'w') || !ID.test(id) || !isKnownId(id)) return null;
    if (kind === 'w') {
      // The right guess ends the game, so it can only be last.
      if (i !== parts.length - 1) return null;
      entries.push({ kind: 'win', id });
    } else {
      if (seen.has(id)) return null;
      seen.add(id);
      entries.push({ kind: 'miss', id });
    }
  }
  return { entries };
}

/** The squares for Share and the results: right, wrong guess, skip, unused. */
export const SQUARES = { w: '🟩', m: '🟥', s: '⬜', unused: '⬛' } as const;

export function shareSquares(marks: string): string {
  const row: string[] = [...marks].map((c) => (c === 'w' ? SQUARES.w : c === 'm' ? SQUARES.m : SQUARES.s));
  while (row.length < MAX_TRIES) row.push(SQUARES.unused);
  return row.join('');
}

export function labelOf(detail: TuneDetail): string {
  return detail.marks.endsWith('w') ? `Got it in ${detail.marks.length}` : 'Missed it';
}
