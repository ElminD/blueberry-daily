// Moving in from the old address. The app used to live at elmind.github.io/blueberry-daily, and a
// browser keeps each address's saves apart. The page there now (pages/index.html) sends people here
// with their saves after the #, a part of the address that never goes to a server. This takes them
// in once per device, and only fills gaps: nothing already saved here is replaced.
import { finishedCount, withAccountResults } from '../account/merge';
import { PROGRESS_STORAGE_KEY, loadProgress, saveProgress, type StorageLike } from '../daily/progress';

export const MOVE_IN_PREFIX = '#moved=';
/** Set once saves have been taken in, so an old bookmark cannot bring them back after signing out. */
export const MOVED_IN_KEY = 'blueberry-daily:moved-in';

/** Saves that are copied as they are: outfits and the arcade. Each is checked by its own reader when it is used. */
const COPIED_KEYS = ['blueberry-daily:wardrobe', 'blueberry-daily:arcade:lemonade', 'blueberry-daily:salon:v1'];

function decode(text: string): Record<string, unknown> | null {
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    const saves: unknown = JSON.parse(json);
    return typeof saves === 'object' && saves !== null && !Array.isArray(saves) ? (saves as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Takes in the saves in the address, if there are any. Returns true if it used them. */
export function moveIn(hash: string, storage: StorageLike | null): boolean {
  if (!storage || !hash.startsWith(MOVE_IN_PREFIX)) return false;
  try {
    if (storage.getItem(MOVED_IN_KEY)) return false;
    const saves = decode(hash.slice(MOVE_IN_PREFIX.length));
    if (!saves) return false;
    const old = (key: string) => (typeof saves[key] === 'string' ? (saves[key] as string) : null);

    // The app's own reader checks the record, and knows the oldest kind too.
    const theirs = loadProgress({ getItem: old, setItem: () => {} });
    const ours = loadProgress(storage);
    const merged = { ...withAccountResults(theirs, ours), greetingSeen: ours.greetingSeen || theirs.greetingSeen };
    if (finishedCount(merged) > finishedCount(ours) || storage.getItem(PROGRESS_STORAGE_KEY) === null) {
      if (!saveProgress(storage, merged)) return false;
    }
    for (const key of COPIED_KEYS) {
      const value = old(key);
      if (value !== null && storage.getItem(key) === null) storage.setItem(key, value);
    }
    storage.setItem(MOVED_IN_KEY, '1');
    return true;
  } catch {
    return false;
  }
}
