import { describe, expect, test } from 'vitest';
import { FULL_MARKS_KM, MAX_PLACE_POINTS, ZERO_POINTS_KM, mapScoreBand, placePoints } from './scoring';

describe('placePoints', () => {
  test('gives full marks up to the generous radius', () => {
    expect(placePoints(0)).toBe(100);
    expect(placePoints(FULL_MARKS_KM / 2)).toBe(100);
    expect(placePoints(FULL_MARKS_KM)).toBe(100);
  });

  test('gives nothing from the far limit on, and for nonsense', () => {
    expect(placePoints(ZERO_POINTS_KM)).toBe(0);
    expect(placePoints(15_000)).toBe(0);
    expect(placePoints(Number.NaN)).toBe(0);
  });

  test('never goes up as the distance grows, and stays a whole number from 0 to 100', () => {
    let previous = MAX_PLACE_POINTS;
    for (let km = 0; km <= 20_000; km += 5) {
      const points = placePoints(km);
      expect(Number.isInteger(points)).toBe(true);
      expect(points).toBeGreaterThanOrEqual(0);
      expect(points).toBeLessThanOrEqual(previous);
      previous = points;
    }
  });

  test('changes smoothly: no jump of more than 2 points per 25 km', () => {
    for (let km = 0; km <= ZERO_POINTS_KM; km += 25) {
      expect(placePoints(km) - placePoints(km + 25)).toBeLessThanOrEqual(2);
    }
  });

  test('matches the documented values', () => {
    expect(placePoints(250)).toBe(89);
    expect(placePoints(500)).toBe(76);
    expect(placePoints(1000)).toBe(53);
    expect(placePoints(2000)).toBe(19);
    expect(placePoints(3000)).toBe(2);
  });
});

describe('mapScoreBand', () => {
  test('uses 40% and 70% of the maximum', () => {
    expect(mapScoreBand(0, 500)).toBe('low');
    expect(mapScoreBand(199, 500)).toBe('low');
    expect(mapScoreBand(200, 500)).toBe('good');
    expect(mapScoreBand(349, 500)).toBe('good');
    expect(mapScoreBand(350, 500)).toBe('great');
    expect(mapScoreBand(500, 500)).toBe('great');
    expect(mapScoreBand(10, 0)).toBe('low');
  });
});
