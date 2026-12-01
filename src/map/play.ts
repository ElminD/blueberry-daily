// The rules of playing one "Where's Blueberry?" Level, as a pure reducer, plus
// saving and restoring a Level in progress.
//
// For each place: she taps to drop a pin (and may tap again to move it), then
// confirms. The reveal shows the real spot, the distance and the points; Next
// moves on. After the last place the Level is finished. There is no timer.
import { distanceKm, type LonLat } from './geo';
import { MAX_PLACE_POINTS, mapScoreBand, placePoints } from './scoring';
import type { MapLevel, MapLevelResult, MapPlaceResult } from './types';

export type MapPhase = 'guessing' | 'revealed' | 'finished';

export interface MapPlayState {
  readonly day: number;
  /** The place being guessed or revealed (equals the number of places when finished). */
  readonly index: number;
  readonly phase: MapPhase;
  /** The pin she has dropped for the current place, if any. */
  readonly pin: LonLat | null;
  /** One result per confirmed place, in order. */
  readonly results: readonly MapPlaceResult[];
}

export type MapPlayAction = { type: 'pin'; at: LonLat } | { type: 'confirm' } | { type: 'next' };

export function startMapLevel(level: MapLevel): MapPlayState {
  return { day: level.day, index: 0, phase: 'guessing', pin: null, results: [] };
}

/** Scores one guess against the place it was for. */
export function scoreGuess(place: MapLevel['places'][number], guess: LonLat): MapPlaceResult {
  const km = distanceKm(guess, place);
  return { place, guess, distanceKm: km, points: placePoints(km) };
}

/** Applies one action. Actions that make no sense in the current phase are ignored. */
export function mapPlayReducer(level: MapLevel, state: MapPlayState, action: MapPlayAction): MapPlayState {
  switch (action.type) {
    case 'pin':
      if (state.phase !== 'guessing') return state;
      return { ...state, pin: normalizeLonLat(action.at) };
    case 'confirm': {
      const place = level.places[state.index];
      if (state.phase !== 'guessing' || !state.pin || !place) return state;
      return { ...state, phase: 'revealed', pin: null, results: [...state.results, scoreGuess(place, state.pin)] };
    }
    case 'next': {
      if (state.phase !== 'revealed') return state;
      const index = state.index + 1;
      if (index >= level.places.length) return { ...state, index, phase: 'finished', pin: null };
      return { ...state, index, phase: 'guessing', pin: null };
    }
  }
}

/** The result of a Level from its confirmed places. */
export function mapLevelResult(level: MapLevel, results: readonly MapPlaceResult[]): MapLevelResult {
  const total = results.reduce((sum, result) => sum + result.points, 0);
  const max = level.places.length * MAX_PLACE_POINTS;
  return { day: level.day, places: results, total, max, band: mapScoreBand(total, max) };
}

/** A pin always lies on the map: longitude -180 to 180, latitude -90 to 90. */
function normalizeLonLat({ lon, lat }: LonLat): LonLat {
  return { lon: Math.min(180, Math.max(-180, lon)), lat: Math.min(90, Math.max(-90, lat)) };
}

// ---------------------------------------------------------------------------
// Saving a Level in progress. Only confirmed guesses are kept: on restore the
// Level reopens on the reveal of the last confirmed place (or the first place,
// if none), so nothing she confirmed is ever lost or replayed.

const SAVE_VERSION = 1;

interface SavedMapProgress {
  readonly v: typeof SAVE_VERSION;
  readonly day: number;
  readonly guesses: readonly LonLat[];
}

/** Text to store for a Level in progress. */
export function serializeMapProgress(state: MapPlayState): string {
  const saved: SavedMapProgress = { v: SAVE_VERSION, day: state.day, guesses: state.results.map((result) => result.guess) };
  return JSON.stringify(saved);
}

/**
 * The state saved by serializeMapProgress, rebuilt against the Level (scores are
 * recomputed, never trusted from storage). Null if the text is missing, broken,
 * or for another day.
 */
export function restoreMapProgress(text: string | null, level: MapLevel): MapPlayState | null {
  if (!text) return null;
  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isSaved(saved) || saved.day !== level.day || saved.guesses.length > level.places.length) return null;
  if (saved.guesses.length === 0) return startMapLevel(level);
  const results = saved.guesses.map((guess, i) => scoreGuess(level.places[i]!, guess));
  return { day: level.day, index: results.length - 1, phase: 'revealed', pin: null, results };
}

function isSaved(value: unknown): value is SavedMapProgress {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.v === SAVE_VERSION &&
    Number.isInteger(v.day) &&
    Array.isArray(v.guesses) &&
    v.guesses.every(
      (g: unknown) =>
        typeof g === 'object' &&
        g !== null &&
        Number.isFinite((g as LonLat).lon) &&
        Number.isFinite((g as LonLat).lat) &&
        Math.abs((g as LonLat).lon) <= 180 &&
        Math.abs((g as LonLat).lat) <= 90,
    )
  );
}
