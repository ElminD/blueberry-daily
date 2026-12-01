// Points for one guess in "Where's Blueberry?", and the Score Reaction band for a Level.
import type { ScoreBand } from '../game/score';

/** A guess this close (km) scores full marks: about a fingertip on a phone map. */
export const FULL_MARKS_KM = 50;
/** A guess this far away (km) or further scores nothing. */
export const ZERO_POINTS_KM = 3500;
export const MAX_PLACE_POINTS = 100;

/**
 * Points for a guess `km` away, 0 to 100. Full marks up to FULL_MARKS_KM, then a
 * quadratic ease down to 0 at ZERO_POINTS_KM: points fall quickly for the first
 * few hundred km and gently near the end. Some values: 250 km → 89, 500 km → 76,
 * 1,000 km → 53, 2,000 km → 19, 3,000 km → 2.
 */
export function placePoints(km: number): number {
  if (Number.isNaN(km) || km >= ZERO_POINTS_KM) return 0;
  if (km <= FULL_MARKS_KM) return MAX_PLACE_POINTS;
  const t = (km - FULL_MARKS_KM) / (ZERO_POINTS_KM - FULL_MARKS_KM);
  return Math.round(MAX_PLACE_POINTS * (1 - t) ** 2);
}

/** Share of the Level maximum for a "good" Score Reaction (200 of 500). */
export const MAP_GOOD_SHARE = 0.4;
/** Share of the Level maximum for a "great" Score Reaction (350 of 500). */
export const MAP_GREAT_SHARE = 0.7;

export function mapScoreBand(total: number, max: number): ScoreBand {
  if (max <= 0) return 'low';
  const share = total / max;
  if (share >= MAP_GREAT_SHARE) return 'great';
  if (share >= MAP_GOOD_SHARE) return 'good';
  return 'low';
}
