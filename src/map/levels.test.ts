// The gate for committed "Where's Blueberry?" Level files and the city list.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { generateMapLevels } from './generate';
import { loadMapLevels, mapLevelFileName } from './levels';
import { CITY_LIST } from './test-level';
import { REGIONS, type MapLevel } from './types';
import { validateMapLevel } from './validate';

const folder = resolve(__dirname, '../../levels/map');
const files = readdirSync(folder).filter((name) => name.endsWith('.json'));
const committed = files.map((name) => ({ name, level: JSON.parse(readFileSync(join(folder, name), 'utf8')) as MapLevel }));

describe('committed map Levels', () => {
  test('there are Levels for days 1 to 120 at least, with no gaps', () => {
    const daysFound = committed.map(({ level }) => level.day).sort((a, b) => a - b);
    expect(daysFound.length).toBeGreaterThanOrEqual(120);
    daysFound.forEach((day, index) => expect(day).toBe(index + 1));
  });

  test.each(files)('%s is valid and named for its day', (name) => {
    const { level } = committed.find((entry) => entry.name === name)!;
    expect(validateMapLevel(level, CITY_LIST)).toEqual([]);
    expect(name).toBe(mapLevelFileName(level.day));
  });

  test('match what the generator makes (no hand edits to generated days)', () => {
    // Days with a personal place (no `city`) are made by hand; every other day is remade from
    // the days before it, the way npm run map:generate made it.
    const all = committed.map(({ level }) => level).sort((a, b) => a.day - b.day);
    for (const level of all) {
      if (level.places.some((place) => place.city === undefined)) continue;
      const history = all.filter((other) => other.day < level.day);
      expect(generateMapLevels({ cities: CITY_LIST, days: [level.day], history })).toEqual([level]);
    }
  });

  test('are all bundled into the app', () => {
    const bundled = loadMapLevels();
    expect(bundled.size).toBe(committed.length);
    expect(bundled.get(1)).toEqual(committed.find(({ level }) => level.day === 1)!.level);
  });
});

describe('city list', () => {
  test('has 300 to 500 cities with unique ids', () => {
    expect(CITY_LIST.length).toBeGreaterThanOrEqual(300);
    expect(CITY_LIST.length).toBeLessThanOrEqual(500);
    expect(new Set(CITY_LIST.map((city) => city.id)).size).toBe(CITY_LIST.length);
  });

  test('every city is complete and on the map', () => {
    for (const city of CITY_LIST) {
      expect(city.name.trim()).not.toBe('');
      expect(city.country.trim()).not.toBe('');
      expect(Math.abs(city.lat)).toBeLessThanOrEqual(85);
      expect(city.lat).toBeGreaterThanOrEqual(-60);
      expect(Math.abs(city.lon)).toBeLessThanOrEqual(180);
      expect([1, 2, 3]).toContain(city.tier);
      expect(REGIONS).toContain(city.region);
    }
  });

  test('has cities of every tier in every region', () => {
    for (const region of REGIONS) {
      for (const tier of [1, 2, 3]) {
        expect(CITY_LIST.some((city) => city.region === region && city.tier === tier), `${region} tier ${tier}`).toBe(true);
      }
    }
  });

  test('sits in the right hemispheres (a check that latitude and longitude are not swapped)', () => {
    const find = (id: string) => CITY_LIST.find((city) => city.id === id)!;
    expect(find('london-gb').lat).toBeGreaterThan(50);
    expect(Math.abs(find('london-gb').lon)).toBeLessThan(1);
    expect(find('sydney-au').lat).toBeLessThan(-30);
    expect(find('sydney-au').lon).toBeGreaterThan(150);
    expect(find('buenos-aires-ar').lon).toBeLessThan(-55);
    expect(find('tokyo-jp').lon).toBeGreaterThan(135);
  });
});
