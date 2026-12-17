// Which days Blueberry's Word, Where's Blueberry? and The Blueberry Show have a
// Level, and where each keeps a part-played Level. These Games save their own
// Level in progress, one key per day, so an earlier day never overwrites today's.
// The app hands them the same storage as the progress record, which a rehearsal
// wraps (storage.ts): there every key gets the rehearsal suffix, so a rehearsal
// never touches real saves.
//
// Kept light on purpose: the home screen reads this without loading the Games.
import type { StorageLike } from '../daily/progress';
import { mapProgressKey } from '../map/storage';
import { WORD_KEY_PREFIX, wordStorageKey } from '../word/storage';
import { REHEARSAL_KEY_SUFFIX } from './storage';

/** The last day with a bundled Where's Blueberry? Level (levels/map/day-001 to day-365; checked by a test). */
export const MAP_LAST_DAY = 365;
/** The last day with a bundled Blueberry Show Level (show-levels/day-001 to day-365; checked by a test). */
export const SHOW_LAST_DAY = 365;

/** Blueberry's Word never runs out: its word list starts over after the last word. */
export function hasWordLevel(day: number): boolean {
  return day >= 1;
}

export function hasMapLevel(day: number): boolean {
  return day >= 1 && day <= MAP_LAST_DAY;
}

export function hasShowLevel(day: number): boolean {
  return day >= 1 && day <= SHOW_LAST_DAY;
}

/** "blueberry-daily:word:day-5" (the word module's own per-day key). */
export function wordSaveKey(day: number): string {
  return wordStorageKey(WORD_KEY_PREFIX, day);
}

/** "blueberry-daily:map:in-progress:day-5". */
export function mapSaveKey(day: number): string {
  return mapProgressKey(`:day-${day}`);
}

/**
 * "blueberry-daily:show:in-progress:day-5": the show's own key (SHOW_STORAGE_KEY, which a
 * test checks) per day. Spelled out so the home screen does not load the show's rules.
 */
export function showSaveKey(day: number): string {
  return `blueberry-daily:show:in-progress:day-${day}`;
}

/** "blueberry-daily:game:<id>:day-5", for the games in src/games/. */
export function miniGameSaveKey(id: string, day: number): string {
  return `blueberry-daily:game:${id}:day-${day}`;
}

/** True when a part-played (or just finished, not yet recorded) Level is saved under the key. */
export function hasSave(storage: StorageLike | null, key: string): boolean {
  try {
    const saved = storage?.getItem(key);
    return saved != null && saved !== '';
  } catch {
    return false;
  }
}

const SAVE_KEY = /^blueberry-daily:(?:word:day-\d+|map:in-progress:day-\d+|show:in-progress:day-\d+|game:[a-z-]+:day-\d+)(:rehearsal)?$/;

/**
 * Of every key in localStorage, the per-day Level saves of these Games that ?reset
 * clears: the rehearsal ones in a rehearsal, the real ones otherwise. The ?word, ?map
 * and ?show test routes keep their own keys, which are never cleared here.
 */
export function gameSaveKeysToReset(keys: readonly string[], rehearsal: boolean): string[] {
  return keys.filter((key) => {
    const match = SAVE_KEY.exec(key);
    return match !== null && (match[1] === REHEARSAL_KEY_SUFFIX) === rehearsal;
  });
}
