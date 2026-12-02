// What the salon remembers on the phone: her best shift, and the stars that earn unlocks. Kept under
// its own key, apart from the daily games. Storage can be missing or broken, so every read and write
// is guarded and a bad record just starts fresh.
import type { StorageLike } from '../../daily/progress';

export const SALON_SAVE_KEY = 'blueberry-daily:salon:v1';

export interface SalonSave {
  /** The most tips earned in one shift. */
  readonly bestTips: number;
  /** Stars earned over every shift: what unlocks colors, attachments and decor. */
  readonly stars: number;
  /** Clients served, ever. */
  readonly clients: number;
}

export const EMPTY_SAVE: SalonSave = { bestTips: 0, stars: 0, clients: 0 };

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

export function loadSalon(storage: StorageLike | null | undefined): SalonSave {
  try {
    const raw = storage?.getItem(SALON_SAVE_KEY);
    if (!raw) return EMPTY_SAVE;
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return EMPTY_SAVE;
    const record = data as Record<string, unknown>;
    return { bestTips: count(record.bestTips), stars: count(record.stars), clients: count(record.clients) };
  } catch {
    return EMPTY_SAVE;
  }
}

export function saveSalon(storage: StorageLike | null | undefined, save: SalonSave): void {
  try {
    storage?.setItem(SALON_SAVE_KEY, JSON.stringify(save));
  } catch {
    // A full or blocked store only means the phone forgets; the shift goes on.
  }
}

/** The record after one more client: their stars banked, and the best shift raised if this one beat it. */
export function recordClient(save: SalonSave, stars: number, shiftTips: number): SalonSave {
  return { bestTips: Math.max(save.bestTips, shiftTips), stars: save.stars + stars, clients: save.clients + 1 };
}
