// Strict checks for a "Where's Blueberry?" Level file. Every committed file under
// levels/map/ goes through this in src/map/levels.test.ts.
import { PLACES_PER_LEVEL, type City, type MapLevel } from './types';

const LEVEL_KEYS = new Set(['day', 'places']);
const PLACE_KEYS = new Set(['city', 'name', 'country', 'note', 'lat', 'lon']);

/** Every problem with a Level, as readable sentences. An empty list means it is valid. */
export function validateMapLevel(value: unknown, cities: readonly City[]): string[] {
  const errors: string[] = [];
  if (!isObject(value)) return ['The Level is not an object.'];
  for (const key of Object.keys(value)) if (!LEVEL_KEYS.has(key)) errors.push(`Unknown Level field "${key}".`);
  if (!Number.isInteger(value.day) || (value.day as number) < 1) errors.push('"day" must be a whole number from 1.');
  if (!Array.isArray(value.places)) return [...errors, '"places" must be a list.'];
  if (value.places.length !== PLACES_PER_LEVEL) errors.push(`A Level needs exactly ${PLACES_PER_LEVEL} places, not ${value.places.length}.`);

  const byId = new Map(cities.map((city) => [city.id, city]));
  const seenCities = new Set<string>();
  const seenSpots = new Set<string>();
  value.places.forEach((place: unknown, index: number) => {
    const where = `Place ${index + 1}`;
    if (!isObject(place)) {
      errors.push(`${where} is not an object.`);
      return;
    }
    for (const key of Object.keys(place)) if (!PLACE_KEYS.has(key)) errors.push(`${where} has an unknown field "${key}".`);
    if (!isText(place.name)) errors.push(`${where} needs a "name".`);
    if (place.country !== undefined && !isText(place.country)) errors.push(`${where} has an empty "country".`);
    if (place.note !== undefined && !isText(place.note)) errors.push(`${where} has an empty "note".`);
    const latOk = isFiniteNumber(place.lat) && place.lat >= -90 && place.lat <= 90;
    const lonOk = isFiniteNumber(place.lon) && place.lon >= -180 && place.lon <= 180;
    if (!latOk) errors.push(`${where} needs "lat" between -90 and 90.`);
    if (!lonOk) errors.push(`${where} needs "lon" between -180 and 180.`);
    if (latOk && lonOk) {
      const spot = `${place.lat},${place.lon}`;
      if (seenSpots.has(spot)) errors.push(`${where} is at the same spot as an earlier place.`);
      seenSpots.add(spot);
    }
    if (place.city !== undefined) {
      const city = typeof place.city === 'string' ? byId.get(place.city) : undefined;
      if (!city) {
        errors.push(`${where} names a city that is not in the city list: ${JSON.stringify(place.city)}.`);
        return;
      }
      if (seenCities.has(city.id)) errors.push(`${where} repeats ${city.id}.`);
      seenCities.add(city.id);
      if (place.name !== city.name || place.country !== city.country || place.lat !== city.lat || place.lon !== city.lon) {
        errors.push(`${where} (${city.id}) does not match the city list's name, country and coordinates.`);
      }
    }
  });
  return errors;
}

/** Narrows a value that passed validateMapLevel. Throws with every problem otherwise. */
export function asMapLevel(value: unknown, cities: readonly City[]): MapLevel {
  const errors = validateMapLevel(value, cities);
  if (errors.length > 0) throw new Error(errors.join('\n'));
  return value as MapLevel;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
