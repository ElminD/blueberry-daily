import { describe, expect, test } from 'vitest';
import { EARTH_RADIUS_KM, distanceKm, kmToMiles, milesLabel } from './geo';

describe('distanceKm', () => {
  test('is zero for the same point', () => {
    expect(distanceKm({ lon: 12.5, lat: 41.9 }, { lon: 12.5, lat: 41.9 })).toBe(0);
  });

  test('one degree along the equator is about 111 km', () => {
    expect(distanceKm({ lon: 0, lat: 0 }, { lon: 1, lat: 0 })).toBeCloseTo(111.195, 2);
  });

  test('pole to pole is half the circumference', () => {
    expect(distanceKm({ lon: 0, lat: 90 }, { lon: 0, lat: -90 })).toBeCloseTo(Math.PI * EARTH_RADIUS_KM, 6);
  });

  test('antipodes are half the circumference apart, across the date line too', () => {
    expect(distanceKm({ lon: 170, lat: 10 }, { lon: -10, lat: -10 })).toBeCloseTo(Math.PI * EARTH_RADIUS_KM, 3);
  });

  test('takes the short way across the date line', () => {
    expect(distanceKm({ lon: 179.5, lat: 0 }, { lon: -179.5, lat: 0 })).toBeCloseTo(111.195, 2);
  });

  test('matches known city distances within 1%', () => {
    const london = { lon: -0.1278, lat: 51.5074 };
    const paris = { lon: 2.3522, lat: 48.8566 };
    const newYork = { lon: -74.006, lat: 40.7128 };
    const losAngeles = { lon: -118.2437, lat: 34.0522 };
    expect(distanceKm(london, paris)).toBeGreaterThan(340);
    expect(distanceKm(london, paris)).toBeLessThan(347);
    expect(distanceKm(newYork, losAngeles)).toBeGreaterThan(3900);
    expect(distanceKm(newYork, losAngeles)).toBeLessThan(3975);
  });

  test('is symmetric', () => {
    const a = { lon: -43.2, lat: -22.9 };
    const b = { lon: 139.7, lat: 35.7 };
    expect(distanceKm(a, b)).toBeCloseTo(distanceKm(b, a), 9);
  });
});

describe('miles', () => {
  test('converts kilometers to miles', () => {
    expect(kmToMiles(1.609344)).toBeCloseTo(1, 9);
    expect(kmToMiles(100)).toBeCloseTo(62.137, 3);
  });

  test('labels distances in whole miles', () => {
    expect(milesLabel(0.5)).toBe('less than a mile');
    expect(milesLabel(1.7)).toBe('1 mile');
    expect(milesLabel(100)).toBe('62 miles');
    expect(milesLabel(5000)).toBe('3,107 miles');
  });
});
