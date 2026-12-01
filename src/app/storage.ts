// Where progress is kept. localStorage can be missing or throw (private
// browsing, blocked site data), so every access is guarded; without it the app
// still works for the session, it just forgets on reload.
import type { StorageLike } from '../daily/progress';

/** The browser's localStorage, or null if it cannot be used. */
export function browserStorage(): StorageLike | null {
  try {
    const storage = window.localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

/** Suffix for the keys a rehearsal (?date or ?sample) writes, so it never mixes with the real record. */
export const REHEARSAL_KEY_SUFFIX = ':rehearsal';

/** The same storage under separate keys, for rehearsals. */
export function rehearsalStorage(storage: StorageLike | null): StorageLike | null {
  if (!storage) return null;
  return {
    getItem: (key) => storage.getItem(key + REHEARSAL_KEY_SUFFIX),
    setItem: (key, value) => storage.setItem(key + REHEARSAL_KEY_SUFFIX, value),
    removeItem: (key) => storage.removeItem?.(key + REHEARSAL_KEY_SUFFIX),
  };
}
