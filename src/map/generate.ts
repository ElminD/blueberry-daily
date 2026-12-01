// Picks the places for "Where's Blueberry?" Daily Levels from the city list.
// Pure and deterministic: the same cities, days, history and seed always give
// the same Levels. Run through scripts/map/generate-levels.ts.
import { distanceKm } from './geo';
import { PLACES_PER_LEVEL, type City, type FameTier, type MapLevel, type MapPlace, type Region } from './types';

/** A city is not used again for this many days (so at most once in any 30-day stretch). */
export const NO_REPEAT_DAYS = 30;
/** No two places in a Level are closer than this (km), so the map is used broadly. */
export const MIN_SPREAD_KM = 800;
/** At most this many places in a Level from one region... */
export const MAX_PER_REGION = 2;
/** ...and at least this many regions per Level. */
export const MIN_REGIONS = 4;

/**
 * The fame tiers of a day's five places, by weekday (Day 1 is a Sunday). Monday
 * is the easiest and the week gets harder towards Saturday; Sunday is medium.
 */
export const WEEKDAY_TIERS: Readonly<Record<number, readonly FameTier[]>> = {
  0: [1, 1, 2, 2, 3], // Sunday
  1: [1, 1, 1, 2, 2], // Monday
  2: [1, 1, 2, 2, 2], // Tuesday
  3: [1, 1, 2, 2, 3], // Wednesday
  4: [1, 2, 2, 2, 3], // Thursday
  5: [1, 2, 2, 3, 3], // Friday
  6: [2, 2, 2, 3, 3], // Saturday
};
/** The Birthday's Level: all world-famous cities. */
export const DAY_ONE_TIERS: readonly FameTier[] = [1, 1, 1, 1, 1];

export const DEFAULT_SEED = 'blueberry-map';
const MAX_ATTEMPTS = 500;

/** The fame tiers for a day number. */
export function tiersForDay(day: number): readonly FameTier[] {
  if (day === 1) return DAY_ONE_TIERS;
  return WEEKDAY_TIERS[(day - 1) % 7]!;
}

export function placeFromCity(city: City): MapPlace {
  return { city: city.id, name: city.name, country: city.country, lat: city.lat, lon: city.lon };
}

export interface GenerateOptions {
  readonly cities: readonly City[];
  /** The days to make, in increasing order. */
  readonly days: readonly number[];
  /** Levels already made (committed), so their cities are not repeated too soon. */
  readonly history?: readonly MapLevel[];
  readonly seed?: string;
}

/** Makes one Level per day. Throws if the rules cannot be met for a day. */
export function generateMapLevels({ cities, days, history = [], seed = DEFAULT_SEED }: GenerateOptions): MapLevel[] {
  const lastUsed = new Map<string, number>();
  const remember = (level: MapLevel) => {
    for (const place of level.places) if (place.city) lastUsed.set(place.city, Math.max(lastUsed.get(place.city) ?? 0, level.day));
  };
  history.forEach(remember);

  const levels: MapLevel[] = [];
  for (const day of days) {
    const fresh = cities.filter((city) => {
      const used = lastUsed.get(city.id);
      return used === undefined || Math.abs(day - used) >= NO_REPEAT_DAYS;
    });
    const picked = pickDay(fresh, tiersForDay(day), `${seed}:${day}`);
    if (!picked) throw new Error(`Could not pick ${PLACES_PER_LEVEL} places for day ${day} within the rules.`);
    const level: MapLevel = { day, places: picked.map(placeFromCity) };
    remember(level);
    levels.push(level);
  }
  return levels;
}

function pickDay(fresh: readonly City[], tiers: readonly FameTier[], seed: string): City[] | null {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const random = mulberry32(hashString(`${seed}:${attempt}`));
    const chosen: City[] = [];
    const regionCount = new Map<Region, number>();
    for (const tier of tiers) {
      const allowed = fresh.filter(
        (city) =>
          city.tier === tier &&
          !chosen.includes(city) &&
          (regionCount.get(city.region) ?? 0) < MAX_PER_REGION &&
          chosen.every((other) => distanceKm(city, other) >= MIN_SPREAD_KM),
      );
      // Prefer a region the Level does not have yet.
      const newRegion = allowed.filter((city) => !regionCount.has(city.region));
      const pool = newRegion.length > 0 ? newRegion : allowed;
      if (pool.length === 0) break;
      const city = pool[Math.floor(random() * pool.length)]!;
      chosen.push(city);
      regionCount.set(city.region, (regionCount.get(city.region) ?? 0) + 1);
    }
    if (chosen.length === tiers.length && regionCount.size >= MIN_REGIONS) {
      // Ask the easier ones first; shuffle within a tier so the order is not alphabetical.
      return chosen
        .map((city) => ({ city, key: city.tier + random() }))
        .sort((a, b) => a.key - b.key)
        .map(({ city }) => city);
    }
  }
  return null;
}

/** A 32-bit FNV-1a hash of a string, used as a seed. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A small seeded random number generator (mulberry32): numbers from 0 up to 1. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
