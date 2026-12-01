// Saving a Blueberry Show play in progress, so it resumes if the app is closed.
// By default one slot holds the most recent play (any day); the daily app passes a
// key per day instead. Loading and saving never throw.
import { boardKeys, type ShowPhase, type ShowState } from './play';
import type { ShowLevel } from './types';

export const SHOW_STATE_VERSION = 1;
export const SHOW_STORAGE_KEY = 'blueberry-daily:show:in-progress';

/** The part of `Storage` the Game uses, so tests can pass a fake. */
export interface ShowStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const PHASES: readonly ShowPhase[] = ['intro', 'board', 'double', 'clue', 'reveal', 'wager', 'final', 'final-reveal', 'finished'];

export function serializeShowState(state: ShowState): string {
  return JSON.stringify({ version: SHOW_STATE_VERSION, state });
}

function isChoice(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 4;
}

/**
 * Reads a saved state back for a Level. Returns null when there is nothing
 * saved, it is for another day, or it does not fit the Level (a broken or
 * outdated save is dropped rather than trusted).
 */
export function restoreShowState(text: string | null, level: ShowLevel): ShowState | null {
  if (!text) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const { version, state } = parsed as { version?: unknown; state?: unknown };
  if (version !== SHOW_STATE_VERSION || typeof state !== 'object' || state === null) return null;
  const s = state as Record<string, unknown>;
  if (s.day !== level.day) return null;
  if (typeof s.phase !== 'string' || !PHASES.includes(s.phase as ShowPhase)) return null;
  const phase = s.phase as ShowPhase;

  const keys = boardKeys(level);
  if (typeof s.picks !== 'object' || s.picks === null || Array.isArray(s.picks)) return null;
  const picks: Record<string, number> = {};
  for (const [key, pick] of Object.entries(s.picks as Record<string, unknown>)) {
    if (!keys.includes(key) || !isChoice(pick)) return null;
    picks[key] = pick;
  }
  const playedAll = keys.every((key) => key in picks);

  const current = s.current;
  if (current !== null && (typeof current !== 'string' || !keys.includes(current))) return null;
  const wager = s.wager;
  if (wager !== null && (typeof wager !== 'number' || !Number.isInteger(wager) || wager < 0)) return null;
  // Missing in saves from before the Double Blueberry.
  const doubleWager = s.doubleWager ?? null;
  if (doubleWager !== null && (typeof doubleWager !== 'number' || !Number.isInteger(doubleWager) || doubleWager <= 0)) return null;
  const finalPick = s.finalPick;
  if (finalPick !== null && !isChoice(finalPick)) return null;

  // The fields each phase needs must be there.
  const needsCurrent = phase === 'double' || phase === 'clue' || phase === 'reveal';
  if (needsCurrent !== (current !== null)) return null;
  if ((phase === 'clue' || phase === 'double') && current !== null && current in picks) return null;
  if (phase === 'double' && doubleWager !== null) return null;
  if (phase === 'reveal' && current !== null && !(current in picks)) return null;
  const afterBoard = phase === 'wager' || phase === 'final' || phase === 'final-reveal' || phase === 'finished';
  if (afterBoard && !playedAll) return null;
  if ((phase === 'final' || phase === 'final-reveal' || phase === 'finished') !== (wager !== null)) return null;
  if ((phase === 'final-reveal' || phase === 'finished') !== (finalPick !== null)) return null;

  return {
    day: level.day,
    phase,
    current: current as string | null,
    picks,
    doubleWager: doubleWager as number | null,
    wager: wager as number | null,
    finalPick: finalPick as number | null,
  };
}

/** The browser's localStorage, or null if it cannot be used. */
export function browserShowStorage(): ShowStorage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadShowState(storage: ShowStorage | null, level: ShowLevel, key: string = SHOW_STORAGE_KEY): ShowState | null {
  try {
    return restoreShowState(storage?.getItem(key) ?? null, level);
  } catch {
    return null;
  }
}

export function saveShowState(storage: ShowStorage | null, state: ShowState, key: string = SHOW_STORAGE_KEY): void {
  try {
    storage?.setItem(key, serializeShowState(state));
  } catch {
    // Full or blocked storage: the play goes on, it just will not resume.
  }
}

export function clearShowState(storage: ShowStorage | null, key: string = SHOW_STORAGE_KEY): void {
  try {
    if (storage?.removeItem) storage.removeItem(key);
    else storage?.setItem(key, '');
  } catch {
    // Nothing to do.
  }
}
