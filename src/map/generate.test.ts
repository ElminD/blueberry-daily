import { describe, expect, test } from 'vitest';
import { distanceKm } from './geo';
import { MIN_REGIONS, MIN_SPREAD_KM, NO_REPEAT_DAYS, generateMapLevels, tiersForDay } from './generate';
import { CITY_LIST } from './test-level';
import { PLACES_PER_LEVEL } from './types';
import { validateMapLevel } from './validate';

const days = Array.from({ length: 120 }, (_, i) => i + 1);
const byId = new Map(CITY_LIST.map((city) => [city.id, city]));
const levels = generateMapLevels({ cities: CITY_LIST, days });

describe('generateMapLevels', () => {
  test('is deterministic', () => {
    expect(generateMapLevels({ cities: CITY_LIST, days })).toEqual(levels);
  });

  test('a different seed gives different Levels', () => {
    expect(generateMapLevels({ cities: CITY_LIST, days: [1, 2], seed: 'other' })).not.toEqual(levels.slice(0, 2));
  });

  test('every Level is valid, with 5 distinct cities', () => {
    for (const level of levels) {
      expect(validateMapLevel(level, CITY_LIST)).toEqual([]);
      expect(new Set(level.places.map((place) => place.city)).size).toBe(PLACES_PER_LEVEL);
    }
  });

  test('no city comes back within 30 days', () => {
    const lastDay = new Map<string, number>();
    for (const level of levels) {
      for (const place of level.places) {
        const before = lastDay.get(place.city!);
        if (before !== undefined) expect(level.day - before).toBeGreaterThanOrEqual(NO_REPEAT_DAYS);
        lastDay.set(place.city!, level.day);
      }
    }
  });

  test('each Level is spread across the world', () => {
    for (const level of levels) {
      const cities = level.places.map((place) => byId.get(place.city!)!);
      expect(new Set(cities.map((city) => city.region)).size).toBeGreaterThanOrEqual(MIN_REGIONS);
      for (let i = 0; i < cities.length; i++) {
        for (let j = i + 1; j < cities.length; j++) expect(distanceKm(cities[i]!, cities[j]!)).toBeGreaterThanOrEqual(MIN_SPREAD_KM);
      }
    }
  });

  test('follows the weekly difficulty: Day 1 easy, Monday easiest, Saturday hardest', () => {
    const difficulty = (day: number) => tiersForDay(day).reduce((sum, tier) => sum + tier, 0);
    expect(tiersForDay(1)).toEqual([1, 1, 1, 1, 1]);
    // Day 2 is a Monday, day 7 a Saturday, day 8 a Sunday.
    for (let day = 3; day <= 7; day++) expect(difficulty(day)).toBeGreaterThanOrEqual(difficulty(day - 1));
    expect(difficulty(2)).toBeLessThan(difficulty(8));
    expect(difficulty(8)).toBeLessThan(difficulty(7));
    for (const level of levels) {
      const tiers = level.places.map((place) => byId.get(place.city!)!.tier).sort();
      expect(tiers).toEqual([...tiersForDay(level.day)].sort());
    }
  });

  test('asks easier places first', () => {
    for (const level of levels) {
      const tiers = level.places.map((place) => byId.get(place.city!)!.tier);
      expect(tiers).toEqual([...tiers].sort());
    }
  });

  test('keeps clear of cities used in the history it is given', () => {
    const history = levels.slice(0, 10);
    const next = generateMapLevels({ cities: CITY_LIST, days: [11, 12], history });
    const recent = new Set(history.slice(-NO_REPEAT_DAYS).flatMap((level) => level.places.map((place) => place.city)));
    for (const level of next) for (const place of level.places) expect(recent.has(place.city)).toBe(false);
  });
});
