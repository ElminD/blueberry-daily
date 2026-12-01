import { describe, expect, test } from 'vitest';
import { CITY_LIST, sampleMapLevel } from './test-level';
import { validateMapLevel } from './validate';

/** A deep copy that a test may change. */
function editable(): { day: unknown; places: Record<string, unknown>[] } & Record<string, unknown> {
  return JSON.parse(JSON.stringify(sampleMapLevel(2)));
}

describe('validateMapLevel', () => {
  test('accepts a good Level', () => {
    expect(validateMapLevel(sampleMapLevel(2), CITY_LIST)).toEqual([]);
  });

  test('accepts a personal place with its own label and a note', () => {
    const level = editable();
    level.places[4] = { name: 'The café where we met', lat: 40.7306, lon: -73.9866, note: 'Two lattes and a croissant.' };
    expect(validateMapLevel(level, CITY_LIST)).toEqual([]);
  });

  test('rejects things that are not Levels', () => {
    expect(validateMapLevel(null, CITY_LIST)).toHaveLength(1);
    expect(validateMapLevel([], CITY_LIST)).toHaveLength(1);
    expect(validateMapLevel({ day: 1 }, CITY_LIST)).toContain('"places" must be a list.');
  });

  test('needs a whole day number from 1', () => {
    for (const day of [0, 1.5, '3', undefined]) {
      const level = editable();
      level.day = day;
      expect(validateMapLevel(level, CITY_LIST)).toContain('"day" must be a whole number from 1.');
    }
  });

  test('needs exactly 5 places', () => {
    const level = editable();
    level.places.pop();
    expect(validateMapLevel(level, CITY_LIST).join()).toMatch(/exactly 5 places/);
  });

  test('rejects coordinates out of range', () => {
    const level = editable();
    level.places[0] = { name: 'Nowhere', lat: 91, lon: 0 };
    level.places[1] = { name: 'Nowhere else', lat: 0, lon: -181 };
    level.places[2] = { name: 'Not a number', lat: Number.NaN, lon: 0 };
    const errors = validateMapLevel(level, CITY_LIST).join('\n');
    expect(errors).toMatch(/Place 1 needs "lat"/);
    expect(errors).toMatch(/Place 2 needs "lon"/);
    expect(errors).toMatch(/Place 3 needs "lat"/);
  });

  test('rejects a city that is not in the list, or does not match it', () => {
    const level = editable();
    level.places[0] = { ...level.places[0], city: 'atlantis-xx' };
    level.places[1] = { ...level.places[1], lat: (level.places[1]!.lat as number) + 1 };
    const errors = validateMapLevel(level, CITY_LIST).join('\n');
    expect(errors).toMatch(/not in the city list/);
    expect(errors).toMatch(/Place 2 .* does not match/);
  });

  test('rejects the same city twice', () => {
    const level = editable();
    level.places[1] = level.places[0]!;
    const errors = validateMapLevel(level, CITY_LIST).join('\n');
    expect(errors).toMatch(/repeats/);
    expect(errors).toMatch(/same spot/);
  });

  test('rejects unknown fields and empty text', () => {
    const level = editable();
    level.extra = true;
    level.places[0] = { ...level.places[0], hint: 'Europe' };
    level.places[1] = { name: ' ', lat: 1, lon: 1, note: '' };
    const errors = validateMapLevel(level, CITY_LIST).join('\n');
    expect(errors).toMatch(/Unknown Level field "extra"/);
    expect(errors).toMatch(/unknown field "hint"/);
    expect(errors).toMatch(/Place 2 needs a "name"/);
    expect(errors).toMatch(/Place 2 has an empty "note"/);
  });
});
