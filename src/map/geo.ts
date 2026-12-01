// Distances on the globe for "Where's Blueberry?".

export interface LonLat {
  /** Degrees east, -180 to 180. */
  readonly lon: number;
  /** Degrees north, -90 to 90. */
  readonly lat: number;
}

/** Mean Earth radius in kilometers (IUGG). */
export const EARTH_RADIUS_KM = 6371.0088;
export const KM_PER_MILE = 1.609344;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in kilometers (haversine formula). */
export function distanceKm(a: LonLat, b: LonLat): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function kmToMiles(km: number): number {
  return km / KM_PER_MILE;
}

/** "312 miles", "1 mile", "less than a mile", with thousands separators. */
export function milesLabel(km: number): string {
  const miles = Math.round(kmToMiles(km));
  if (miles < 1) return 'less than a mile';
  return `${miles.toLocaleString('en-US')} ${miles === 1 ? 'mile' : 'miles'}`;
}
