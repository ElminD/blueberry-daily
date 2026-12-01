// Where a "Where's Blueberry?" Level in progress is kept. Storage may be missing
// or throw (private browsing, blocked site data); every access is guarded so the
// Game still plays, it just cannot resume after a reload.

/** The bits of localStorage this Game uses. */
export interface MapStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The key for the Level in progress. The ?map preview passes a suffix so it never touches the real record. */
export function mapProgressKey(suffix = ''): string {
  return `blueberry-daily:map:in-progress${suffix}`;
}

/** The browser's localStorage, or null if it cannot be used. */
export function browserMapStorage(): MapStorage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readMapProgress(storage: MapStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeMapProgress(storage: MapStorage | null, key: string, text: string): void {
  try {
    storage?.setItem(key, text);
  } catch {
    // Full or blocked: the Level carries on without saving.
  }
}

export function clearMapProgress(storage: MapStorage | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Nothing to do.
  }
}
