// The data shapes for "Where's Blueberry?", the tap-the-map Game.
import type { ScoreBand } from '../game/score';
import type { LonLat } from './geo';

/** How many places one Level asks for. */
export const PLACES_PER_LEVEL = 5;

/**
 * One place to find. A city from the bundled list carries its `city` id; a
 * personal place (added by the owner later) has no `city`, just a label of its
 * own, and may carry a `note` shown when the answer is revealed.
 */
export interface MapPlace extends LonLat {
  /** Id in src/map/data/cities.json, for places taken from the city list. */
  readonly city?: string;
  /** What she is asked to find, e.g. "Lisbon". */
  readonly name: string;
  /** Shown after the name so the question is fair, e.g. "Portugal". */
  readonly country?: string;
  /** An optional line shown on the reveal. */
  readonly note?: string;
}

/** One Level of this Game: the places for one day, in the order they are asked. */
export interface MapLevel {
  readonly day: number;
  readonly places: readonly MapPlace[];
}

/** How well known a city is: 1 world famous, 2 well known, 3 harder. */
export type FameTier = 1 | 2 | 3;

export const REGIONS = ['north-america', 'south-america', 'europe', 'africa', 'west-asia', 'east-asia', 'oceania'] as const;
/** A broad part of the world, used to spread a Level's places across the map. */
export type Region = (typeof REGIONS)[number];

/** One entry of the bundled city list (from Natural Earth). */
export interface City {
  readonly id: string;
  readonly name: string;
  readonly country: string;
  readonly lat: number;
  readonly lon: number;
  readonly tier: FameTier;
  readonly region: Region;
}

/** The outcome of one place. */
export interface MapPlaceResult {
  readonly place: MapPlace;
  readonly guess: LonLat;
  readonly distanceKm: number;
  readonly points: number;
}

/** The outcome of a finished Level, handed to whoever shows or stores it. */
export interface MapLevelResult {
  readonly day: number;
  readonly places: readonly MapPlaceResult[];
  readonly total: number;
  /** Always PLACES_PER_LEVEL * 100 for a full Level. */
  readonly max: number;
  readonly band: ScoreBand;
}

/** The question for a place: "Lisbon, Portugal". */
export function placeLabel(place: Pick<MapPlace, 'name' | 'country'>): string {
  return place.country ? `${place.name}, ${place.country}` : place.name;
}
