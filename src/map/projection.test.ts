import { describe, expect, test } from 'vitest';
import { distanceKm } from './geo';
import {
  MAP_BOUNDS,
  MAX_SCALE,
  clampView,
  fitView,
  initialView,
  isOnMap,
  lonLatToMap,
  lonLatToScreen,
  mapToLonLat,
  mapToScreen,
  minScale,
  panBy,
  screenToLonLat,
  screenToMap,
  START_LON,
  startView,
  zoomAt,
  type View,
} from './projection';

const phone = { width: 351, height: 560 };

/** A few views reached by real pan and zoom steps, to test conversions against. */
function someViews(): View[] {
  const start = initialView(phone);
  const zoomed = zoomAt(start, { x: 100, y: 300 }, 4, phone);
  const panned = panBy(zoomed, -250, 80, phone);
  const deep = zoomAt(panned, { x: 200, y: 200 }, 7.5, phone);
  return [start, zoomed, panned, deep, { scale: 3.3, offsetX: -411.7, offsetY: 18.25 }];
}

describe('map units', () => {
  test('put the corners of the world where expected', () => {
    expect(lonLatToMap({ lon: -180, lat: 90 })).toEqual({ x: 0, y: 0 });
    expect(lonLatToMap({ lon: 180, lat: -90 })).toEqual({ x: 360, y: 180 });
    expect(lonLatToMap({ lon: 0, lat: 0 })).toEqual({ x: 180, y: 90 });
  });

  test('convert both ways', () => {
    for (const at of [{ lon: -9.14, lat: 38.72 }, { lon: 151.2, lat: -33.87 }, { lon: -179.9, lat: 84.9 }]) {
      const back = mapToLonLat(lonLatToMap(at));
      expect(back.lon).toBeCloseTo(at.lon, 10);
      expect(back.lat).toBeCloseTo(at.lat, 10);
    }
  });
});

describe('screen conversion', () => {
  test('screen to map and back is exact for every view', () => {
    for (const view of someViews()) {
      for (const point of [{ x: 0, y: 0 }, { x: 175.5, y: 280.25 }, { x: 351, y: 560 }]) {
        const back = mapToScreen(view, screenToMap(view, point));
        expect(back.x).toBeCloseTo(point.x, 9);
        expect(back.y).toBeCloseTo(point.y, 9);
      }
    }
  });

  test('a place drawn on screen reads back as the same place, after pan and zoom', () => {
    const lisbon = { lon: -9.1449, lat: 38.7227 };
    for (const view of someViews()) {
      const back = screenToLonLat(view, lonLatToScreen(view, lisbon));
      expect(back.lon).toBeCloseTo(lisbon.lon, 9);
      expect(back.lat).toBeCloseTo(lisbon.lat, 9);
    }
  });

  test('one screen pixel is less than one degree at the widest zoom and about 3 km at the closest', () => {
    const start = initialView(phone);
    const a = screenToLonLat(start, { x: 100, y: 280 });
    const b = screenToLonLat(start, { x: 101, y: 280 });
    expect(b.lon - a.lon).toBeCloseTo(360 / phone.width, 9);
    const close: View = { scale: MAX_SCALE, offsetX: -180 * MAX_SCALE, offsetY: -90 * MAX_SCALE };
    const c = screenToLonLat(close, { x: 0, y: 0 });
    const d = screenToLonLat(close, { x: 1, y: 0 });
    expect(distanceKm(c, d)).toBeCloseTo(111.195 / MAX_SCALE, 3);
  });

  test('a tap past the edge of the map is clamped onto it', () => {
    const start = initialView(phone);
    const above = screenToLonLat(start, { x: 10, y: 0 });
    expect(above.lat).toBeCloseTo(85, 9);
    expect(isOnMap(start, { x: 10, y: 0 })).toBe(false);
    expect(isOnMap(start, { x: 10, y: 280 })).toBe(true);
  });
});

describe('view limits', () => {
  test('the whole-map view shows the whole map, centered', () => {
    const view = initialView(phone);
    expect(view.scale).toBeCloseTo(minScale(phone), 9);
    const topLeft = mapToScreen(view, { x: MAP_BOUNDS.minX, y: MAP_BOUNDS.minY });
    const bottomRight = mapToScreen(view, { x: MAP_BOUNDS.maxX, y: MAP_BOUNDS.maxY });
    expect(topLeft.x).toBeCloseTo(0, 9);
    expect(bottomRight.x).toBeCloseTo(phone.width, 9);
    expect(topLeft.y).toBeCloseTo(phone.height - bottomRight.y, 9);
  });

  test('on a portrait phone each place starts with the map filling the height, centered on START_LON', () => {
    const view = startView(phone);
    const top = mapToScreen(view, { x: 0, y: MAP_BOUNDS.minY }).y;
    const bottom = mapToScreen(view, { x: 0, y: MAP_BOUNDS.maxY }).y;
    expect(top).toBeCloseTo(0, 9);
    expect(bottom).toBeCloseTo(phone.height, 9);
    expect(lonLatToScreen(view, { lon: START_LON, lat: 0 }).x).toBeCloseTo(phone.width / 2, 9);
    expect(view.scale).toBeGreaterThan(minScale(phone) * 3);
    // Already legal, so panning sideways works and zooming out reaches the whole map.
    expect(clampView(view, phone)).toEqual(view);
    expect(zoomAt(view, { x: 100, y: 100 }, 0.01, phone).scale).toBeCloseTo(minScale(phone), 9);
    expect(panBy(view, -50, 0, phone).offsetX).toBeCloseTo(view.offsetX - 50, 9);
    expect(panBy(view, 0, 40, phone).offsetY).toBeCloseTo(view.offsetY, 9);
  });

  test('on a wide screen the start view is the whole map', () => {
    const wide = { width: 1200, height: 300 };
    expect(startView(wide)).toEqual(initialView(wide));
  });

  test('zoom stays between the whole map and the closest zoom', () => {
    const start = initialView(phone);
    expect(zoomAt(start, { x: 10, y: 10 }, 0.1, phone).scale).toBeCloseTo(minScale(phone), 9);
    expect(zoomAt(start, { x: 10, y: 10 }, 1e6, phone).scale).toBe(MAX_SCALE);
  });

  test('zooming keeps the point under the fingers still', () => {
    // Zoomed in far enough that the map is bigger than the screen both ways (smaller maps are centered).
    const start = zoomAt(initialView(phone), { x: 175, y: 280 }, 5, phone);
    const focus = { x: 120, y: 260 };
    const before = screenToMap(start, focus);
    const zoomed = zoomAt(start, focus, 3, phone);
    const after = screenToMap(zoomed, focus);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });

  test('the map can never be dragged off screen', () => {
    const zoomed = zoomAt(initialView(phone), { x: 175, y: 280 }, 8, phone);
    for (const [dx, dy] of [[1e5, 0], [-1e5, 0], [0, 1e5], [0, -1e5]] as const) {
      const view = panBy(zoomed, dx, dy, phone);
      const topLeft = mapToScreen(view, { x: MAP_BOUNDS.minX, y: MAP_BOUNDS.minY });
      const bottomRight = mapToScreen(view, { x: MAP_BOUNDS.maxX, y: MAP_BOUNDS.maxY });
      expect(topLeft.x).toBeLessThanOrEqual(1e-9);
      expect(topLeft.y).toBeLessThanOrEqual(1e-9);
      expect(bottomRight.x).toBeGreaterThanOrEqual(phone.width - 1e-9);
      expect(bottomRight.y).toBeGreaterThanOrEqual(phone.height - 1e-9);
    }
  });

  test('a pan inside the limits moves the map by exactly that much', () => {
    const zoomed = zoomAt(initialView(phone), { x: 175, y: 280 }, 8, phone);
    const moved = panBy(zoomed, 30, -20, phone);
    expect(moved.offsetX - zoomed.offsetX).toBeCloseTo(30, 9);
    expect(moved.offsetY - zoomed.offsetY).toBeCloseTo(-20, 9);
  });

  test('clamping a legal view changes nothing', () => {
    for (const view of someViews().slice(0, 4)) expect(clampView(view, phone)).toEqual(view);
  });
});

describe('fitView', () => {
  const padding = 56;

  test('shows both points inside the padding', () => {
    const pairs = [
      [{ lon: -9.14, lat: 38.72 }, { lon: 2.35, lat: 48.86 }],
      [{ lon: 100, lat: 10 }, { lon: 100.1, lat: 10.1 }],
      [{ lon: 18.4, lat: -33.9 }, { lon: 37.6, lat: 55.8 }],
    ];
    for (const points of pairs) {
      const view = fitView(points, phone, padding, 14);
      for (const point of points) {
        const at = lonLatToScreen(view, point);
        expect(at.x).toBeGreaterThanOrEqual(padding - 1e-6);
        expect(at.x).toBeLessThanOrEqual(phone.width - padding + 1e-6);
        expect(at.y).toBeGreaterThanOrEqual(padding - 1e-6);
        expect(at.y).toBeLessThanOrEqual(phone.height - padding + 1e-6);
      }
    }
  });

  test('points far apart stay on screen even where the map edge limits the view', () => {
    const points = [{ lon: -74, lat: 40.7 }, { lon: 151.2, lat: -33.9 }];
    const view = fitView(points, phone, padding, 14);
    for (const point of points) {
      const at = lonLatToScreen(view, point);
      expect(at.x).toBeGreaterThanOrEqual(0);
      expect(at.x).toBeLessThanOrEqual(phone.width);
      expect(at.y).toBeGreaterThanOrEqual(0);
      expect(at.y).toBeLessThanOrEqual(phone.height);
    }
  });

  test('two very close points do not zoom in past the cap', () => {
    const view = fitView([{ lon: 100, lat: 10 }, { lon: 100.01, lat: 10 }], phone, padding, 14);
    expect(view.scale).toBe(14);
  });
});
