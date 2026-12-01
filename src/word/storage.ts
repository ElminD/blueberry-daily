// Saving a Level of Blueberry's Word so a half-played one resumes after the app closes.
// One small record per day under its own key. localStorage can be missing or throw
// (private browsing, blocked site data), so every access is guarded; without it the
// Game still works, it just forgets on reload.
import { MAX_GUESSES, WORD_LENGTH, type WordLevel, type WordState } from './rules';

/** The part of localStorage this needs. */
export interface WordStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Key prefix for real play. */
export const WORD_KEY_PREFIX = 'blueberry-daily:word:';
/** Key prefix for the ?word test route, so testing never touches real progress. */
export const WORD_PREVIEW_KEY_PREFIX = 'blueberry-daily:word-preview:';

const VERSION = 1;

interface SavedWordState {
  v: number;
  day: number;
  answer: string;
  guesses: string[];
  hint: number | null;
}

/** The saved form of a Level in progress (or finished), as JSON text. */
export function serializeWordState(level: WordLevel, state: WordState): string {
  const saved: SavedWordState = {
    v: VERSION,
    day: level.day,
    answer: level.answer,
    guesses: [...state.guesses],
    hint: state.hintPosition,
  };
  return JSON.stringify(saved);
}

/**
 * Reads saved text back. Returns null if it is missing, damaged, from another version, or
 * for a different word (for example if the word list changed), so play starts fresh.
 */
export function restoreWordState(level: WordLevel, text: string | null): WordState | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const saved = raw as Partial<SavedWordState>;
  if (saved.v !== VERSION || saved.day !== level.day || saved.answer !== level.answer) return null;
  const { guesses, hint } = saved;
  if (!Array.isArray(guesses) || guesses.length > MAX_GUESSES) return null;
  if (!guesses.every((g) => typeof g === 'string' && new RegExp(`^[a-z]{${WORD_LENGTH}}$`).test(g))) return null;
  if (!(hint === null || (Number.isInteger(hint) && (hint as number) >= 0 && (hint as number) < WORD_LENGTH))) return null;
  // No guesses after a win.
  const winAt = guesses.indexOf(level.answer);
  if (winAt !== -1 && winAt !== guesses.length - 1) return null;
  const state: WordState = { guesses: [...guesses], hintPosition: hint ?? null };
  return state;
}

/** Load and save for one storage area and key prefix. */
export interface WordStore {
  load(level: WordLevel): WordState | null;
  save(level: WordLevel, state: WordState): void;
  clear(level: WordLevel): void;
}

export function wordStorageKey(prefix: string, day: number): string {
  return `${prefix}day-${day}`;
}

export function createWordStore(storage: WordStorage | null, prefix: string = WORD_KEY_PREFIX): WordStore {
  return {
    load(level) {
      if (!storage) return null;
      try {
        return restoreWordState(level, storage.getItem(wordStorageKey(prefix, level.day)));
      } catch {
        return null;
      }
    },
    save(level, state) {
      if (!storage) return;
      try {
        storage.setItem(wordStorageKey(prefix, level.day), serializeWordState(level, state));
      } catch {
        // Full or blocked storage: keep playing without saving.
      }
    },
    clear(level) {
      if (!storage) return;
      try {
        storage.removeItem?.(wordStorageKey(prefix, level.day));
      } catch {
        // Nothing to do.
      }
    },
  };
}

/** The browser's localStorage, or null if it cannot be used. */
export function browserWordStorage(): WordStorage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}
