import { SphereGeometry, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { distanceKm } from './geo';
import {
  MAX_DISTANCE,
  MIN_DISTANCE,
  START_VIEW,
  blendGlobeViews,
  centerOf,
  clampGlobeView,
  fitGlobe,
  globeToScreen,
  greatCirclePoints,
  isFacing,
  lonLatToVector,
  rotateBy,
  screenToGlobe,
  vectorToLonLat,
  visibleRuns,
  wholeGlobeDistance,
  wrapLon,
  zoomBy,
  type GlobeView,
} from './sphere';

const PHONE = { width: 375, height: 520 };
const close = (a: number, b: number, digits = 6) => expect(a).toBeCloseTo(b, digits);

describe('places and points on the sphere', () => {
  test('round-trips places', () => {
    for (const place of [
      { lon: 0, lat: 0 },
      { lon: -9.14, lat: 38.72 }, // Lisbon
      { lon: 151.21, lat: -33.87 }, // Sydney
      { lon: -179.5, lat: 10 },
      { lon: 120, lat: -60 },
    ]) {
      const back = vectorToLonLat(lonLatToVector(place));
      close(back.lon, place.lon);
      close(back.lat, place.lat);
    }
  });

  test("matches three's sphere UVs, so the equirectangular texture lines up", () => {
    const geometry = new SphereGeometry(1, 36, 18);
    const position = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      // u runs west to east from -180; v runs south (0) to north (1).
      const expected = lonLatToVector({ lon: u * 360 - 180, lat: v * 180 - 90 });
      const actual = new Vector3(position.getX(i), position.getY(i), position.getZ(i));
      expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
    }
  });

  test('wraps longitudes', () => {
    expect(wrapLon(190)).toBe(-170);
    expect(wrapLon(-190)).toBe(170);
    expect(wrapLon(180)).toBe(-180);
  });
});

describe('the camera', () => {
  test('the spot under the middle of the screen is the view center, and a tap there finds it', () => {
    const view: GlobeView = { lon: -3.7, lat: 40.4, distance: 2 };
    const middle = globeToScreen(view, PHONE, view)!;
    close(middle.x, PHONE.width / 2, 3);
    close(middle.y, PHONE.height / 2, 3);
    const tapped = screenToGlobe(view, PHONE, middle)!;
    close(tapped.lon, view.lon, 4);
    close(tapped.lat, view.lat, 4);
  });

  test('taps land where places are drawn', () => {
    const view: GlobeView = { lon: 20, lat: 30, distance: 2.2 };
    const rome = { lon: 12.5, lat: 41.9 };
    const tapped = screenToGlobe(view, PHONE, globeToScreen(view, PHONE, rome)!)!;
    expect(distanceKm(tapped, rome)).toBeLessThan(1);
  });

  test('north is up and east is to the right', () => {
    const view: GlobeView = { lon: 0, lat: 0, distance: 2 };
    const north = globeToScreen(view, PHONE, { lon: 0, lat: 10 })!;
    const east = globeToScreen(view, PHONE, { lon: 10, lat: 0 })!;
    expect(north.y).toBeLessThan(PHONE.height / 2);
    expect(east.x).toBeGreaterThan(PHONE.width / 2);
  });

  test('places round the back are hidden, and a tap in space finds nothing', () => {
    const view: GlobeView = { lon: 0, lat: 0, distance: 3 };
    expect(isFacing(view, { lon: 180, lat: 0 })).toBe(false);
    expect(globeToScreen(view, PHONE, { lon: 180, lat: 0 })).toBeNull();
    expect(screenToGlobe(view, PHONE, { x: 2, y: 2 })).toBeNull();
  });
});

describe('moving the globe', () => {
  test('dragging right turns the globe to show places further west', () => {
    const turned = rotateBy(START_VIEW, 100, 0, PHONE);
    expect(turned.lon).toBeLessThan(START_VIEW.lon);
    close(turned.lat, START_VIEW.lat);
    expect(rotateBy(START_VIEW, 0, 100, PHONE).lat).toBeGreaterThan(START_VIEW.lat);
  });

  test('zoomed in, the same drag turns it less', () => {
    const far = rotateBy({ ...START_VIEW, distance: 3 }, 50, 0, PHONE);
    const near = rotateBy({ ...START_VIEW, distance: 1.2 }, 50, 0, PHONE);
    expect(Math.abs(near.lon - START_VIEW.lon)).toBeLessThan(Math.abs(far.lon - START_VIEW.lon));
  });

  test('starts with the whole globe on screen, even on a narrow phone', () => {
    for (const size of [PHONE, { width: 343, height: 560 }, { width: 800, height: 500 }]) {
      const distance = wholeGlobeDistance(size);
      const view = { lon: 0, lat: 0, distance };
      // The visible edge (the horizon) is a little short of 90 degrees round from the middle.
      const edge = (Math.acos(1 / distance) * 180) / Math.PI - 0.5;
      const left = globeToScreen(view, size, { lon: -edge, lat: 0 })!;
      const right = globeToScreen(view, size, { lon: edge, lat: 0 })!;
      expect(left.x).toBeGreaterThan(0);
      expect(right.x).toBeLessThan(size.width);
      expect(right.x - left.x).toBeGreaterThan(Math.min(size.width, size.height) * 0.8);
    }
  });

  test('zoom and latitude stay in range', () => {
    expect(zoomBy(START_VIEW, 1000).distance).toBe(MIN_DISTANCE);
    expect(zoomBy(START_VIEW, 0.001).distance).toBe(MAX_DISTANCE);
    expect(clampGlobeView({ lon: 370, lat: 95, distance: 2 })).toEqual({ lon: 10, lat: 80, distance: 2 });
  });
});

describe('the reveal', () => {
  test('fits her pin and the answer on the front of the globe, inside the padding', () => {
    const pin = { lon: 2.35, lat: 48.86 }; // Paris
    const answer = { lon: 139.69, lat: 35.69 }; // Tokyo
    const view = fitGlobe([pin, answer], PHONE, 40);
    for (const point of [pin, answer]) {
      const at = globeToScreen(view, PHONE, point)!;
      expect(at).not.toBeNull();
      expect(at.x).toBeGreaterThanOrEqual(40);
      expect(at.x).toBeLessThanOrEqual(PHONE.width - 40);
    }
  });

  test('a near miss stays zoomed out enough to see the region', () => {
    const view = fitGlobe([{ lon: 2.35, lat: 48.86 }, { lon: 2.4, lat: 48.9 }], PHONE, 40);
    expect(view.distance).toBeGreaterThanOrEqual(1.6);
  });

  test('the center of two places is between them, and opposite places fall back to the first', () => {
    const middle = centerOf([{ lon: -10, lat: 0 }, { lon: 10, lat: 0 }]);
    close(middle.lon, 0);
    expect(centerOf([{ lon: 0, lat: 0 }, { lon: 180, lat: 0 }])).toEqual({ lon: 0, lat: 0 });
  });

  test('blending turns the short way round, through the date line', () => {
    const halfway = blendGlobeViews({ lon: 170, lat: 0, distance: 2 }, { lon: -170, lat: 0, distance: 3 }, 0.5);
    expect(Math.abs(halfway.lon)).toBeCloseTo(180, 4);
    close(halfway.distance, 2.5);
  });

  test('the line follows the great circle and breaks where it goes round the back', () => {
    const line = greatCirclePoints({ lon: -60, lat: 0 }, { lon: 60, lat: 0 }, 12);
    expect(line).toHaveLength(13);
    close(line[6]!.lon, 0);
    const view: GlobeView = { lon: 0, lat: 0, distance: 3 };
    expect(visibleRuns(view, PHONE, line)).toHaveLength(1);
    const behind = greatCirclePoints({ lon: 100, lat: 0 }, { lon: -100, lat: 0 }, 12);
    expect(visibleRuns(view, PHONE, behind)).toHaveLength(0);
  });
});
