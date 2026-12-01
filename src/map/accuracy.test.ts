// How accurate "Where's Blueberry?" is on the 3D globe: a tap right on a city lands on that city
// and scores full marks, the closest zoom is fine enough to pick out a city, and the city data
// itself sits where the real cities are.
import { describe, expect, test } from 'vitest';
import cities from './data/cities.json';
import { distanceKm, type LonLat } from './geo';
import { loadMapLevels } from './levels';
import { FULL_MARKS_KM, MAX_PLACE_POINTS, placePoints } from './scoring';
import { MIN_DISTANCE, globeToScreen, screenToGlobe, startGlobeView, type GlobeView } from './sphere';
import type { City } from './types';

const PHONE = { width: 343, height: 520 };
const NEW_YORK: LonLat = { lon: -73.982, lat: 40.7519 };

/** A zoomed-in view with the place a little off center, as after she spins and zooms to it. */
const zoomedNear = (at: LonLat, distance = 1.3): GlobeView => ({ lon: at.lon + 1.5, lat: at.lat - 1, distance });

/** Where a tap on the place's drawn spot lands; `round` snaps the tap to a whole CSS pixel, as on a phone. */
function tapOn(view: GlobeView, at: LonLat, round = true): LonLat {
  const spot = globeToScreen(view, PHONE, at);
  expect(spot, 'the place is on the front of the globe').not.toBeNull();
  const snap = round ? Math.round : (n: number) => n;
  const landed = screenToGlobe(view, PHONE, { x: snap(spot!.x), y: snap(spot!.y) });
  expect(landed, 'the tap hits the globe').not.toBeNull();
  return landed!;
}

describe('tapping a city on the globe', () => {
  test('tapping New York lands in New York and scores full marks', () => {
    const landed = tapOn(zoomedNear(NEW_YORK), NEW_YORK);
    expect(distanceKm(landed, NEW_YORK)).toBeLessThan(1);
    expect(placePoints(distanceKm(landed, NEW_YORK))).toBe(MAX_PLACE_POINTS);
  });

  test('every Place in every bundled Level: drawing and tapping agree to within meters, and a tap scores 100', () => {
    const levels = [...loadMapLevels().values()];
    expect(levels.length).toBeGreaterThan(100);
    let worstExact = 0;
    let worstOnPhone = 0;
    for (const level of levels) {
      for (const place of level.places) {
        const view = zoomedNear(place);
        worstExact = Math.max(worstExact, distanceKm(tapOn(view, place, false), place));
        const km = distanceKm(tapOn(view, place), place);
        worstOnPhone = Math.max(worstOnPhone, km);
        expect(placePoints(km), `${place.name}, day ${level.day}`).toBe(MAX_PLACE_POINTS);
      }
    }
    // The math itself: where a place is drawn is exactly where a tap there lands.
    expect(worstExact).toBeLessThan(0.01);
    // On a phone a tap lands on a whole pixel; at the reveal zoom that is never more than a few km.
    expect(worstOnPhone).toBeLessThan(3);
  });

  test('at the closest zoom one screen pixel is under 2 km, so she can put the paw right on a city', () => {
    const view: GlobeView = { ...NEW_YORK, distance: MIN_DISTANCE };
    const middle = globeToScreen(view, PHONE, NEW_YORK)!;
    const oneOver = screenToGlobe(view, PHONE, { x: middle.x + 1, y: middle.y })!;
    expect(distanceKm(oneOver, NEW_YORK)).toBeLessThan(2);
  });

  test('from the starting view of the whole globe, a tap on New York is still within the full-marks radius', () => {
    const start = { ...startGlobeView(PHONE), lon: -60, lat: 30 };
    expect(distanceKm(tapOn(start, NEW_YORK), NEW_YORK)).toBeLessThan(FULL_MARKS_KM);
  });

  test('taps near the edge of the globe land exactly where the place is drawn', () => {
    // Close to the horizon the ground is seen side-on, so one pixel covers more of it; the drawing
    // and the tap still agree exactly, and spinning the place to the front makes it precise again.
    const view: GlobeView = { lon: 0, lat: 20, distance: 2 };
    const nearEdge = { lon: 60, lat: 20 };
    expect(distanceKm(tapOn(view, nearEdge, false), nearEdge)).toBeLessThan(0.01);
  });
});

describe('the city data', () => {
  // Reference city-center coordinates. Every city is within 15 km, well inside full marks.
  const REFERENCE: Record<string, LonLat> = {
    'new-york-us': { lat: 40.7128, lon: -74.006 },
    'london-gb': { lat: 51.5074, lon: -0.1278 },
    'paris-fr': { lat: 48.8566, lon: 2.3522 },
    'tokyo-jp': { lat: 35.6762, lon: 139.6503 },
    'sydney-au': { lat: -33.8688, lon: 151.2093 },
    'cairo-eg': { lat: 30.0444, lon: 31.2357 },
    'rio-de-janeiro-br': { lat: -22.9068, lon: -43.1729 },
    'los-angeles-us': { lat: 34.0522, lon: -118.2437 },
    'moscow-ru': { lat: 55.7558, lon: 37.6173 },
    'cape-town-za': { lat: -33.9249, lon: 18.4241 },
    'buenos-aires-ar': { lat: -34.6037, lon: -58.3816 },
    'beijing-cn': { lat: 39.9042, lon: 116.4074 },
    'mumbai-in': { lat: 19.076, lon: 72.8777 },
    'mexico-city-mx': { lat: 19.4326, lon: -99.1332 },
    'toronto-ca': { lat: 43.6532, lon: -79.3832 },
    'istanbul-tr': { lat: 41.0082, lon: 28.9784 },
    'nairobi-ke': { lat: -1.2921, lon: 36.8219 },
    'singapore-sg': { lat: 1.3521, lon: 103.8198 },
    'reykjavik-is': { lat: 64.1466, lon: -21.9426 },
    'honolulu-us': { lat: 21.3069, lon: -157.8583 },
  };
  const byId = new Map((cities as City[]).map((city) => [city.id, city]));

  test.each(Object.entries(REFERENCE))('%s is where the real city is', (id, real) => {
    const city = byId.get(id);
    expect(city).toBeDefined();
    expect(distanceKm(city!, real)).toBeLessThan(15);
  });

  test('every Place in every Level matches its city in the city list', () => {
    for (const level of loadMapLevels().values()) {
      // Hand-placed Places without a city id are checked by the Level validation instead.
      for (const place of level.places.filter((p) => p.city !== undefined)) {
        const city = byId.get(place.city!);
        expect(city, place.city).toBeDefined();
        expect(distanceKm(place, city!)).toBeLessThan(0.1);
      }
    }
  });
});
