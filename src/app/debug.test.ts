import { describe, expect, it } from 'vitest';
import { DEFAULT_SAMPLE_DAYS, isRehearsal, parseDebug, parseLocalDateTime, withoutParam } from './debug';

describe('parseLocalDateTime', () => {
  it('reads a date and time as local time', () => {
    expect(parseLocalDateTime('2026-12-06T09:00')).toEqual(new Date(2026, 11, 6, 9, 0, 0));
    expect(parseLocalDateTime('2026-12-05T23:59:50')).toEqual(new Date(2026, 11, 5, 23, 59, 50));
    expect(parseLocalDateTime('2026-12-06 09:00')).toEqual(new Date(2026, 11, 6, 9, 0, 0));
  });

  it('reads a bare date as local midnight, not UTC', () => {
    expect(parseLocalDateTime('2026-12-07')).toEqual(new Date(2026, 11, 7, 0, 0, 0));
  });

  it('rejects malformed and impossible dates', () => {
    for (const bad of ['', 'tomorrow', '2026-12-6', '2026-02-30', '2026-12-06T25:00', '2026-12-06T09:00Z', '12/06/2026']) {
      expect(parseLocalDateTime(bad)).toBeNull();
    }
  });
});

describe('parseDebug', () => {
  it('finds nothing in a plain address', () => {
    const options = parseDebug('');
    expect(options).toEqual({ kit: false, play: false, date: null, sampleDays: null, reset: false });
    expect(isRehearsal(options)).toBe(false);
  });

  it('reads ?date and ?sample together', () => {
    const options = parseDebug('?sample=3&date=2026-12-06T09:00');
    expect(options.sampleDays).toBe(3);
    expect(options.date).toEqual(new Date(2026, 11, 6, 9));
    expect(isRehearsal(options)).toBe(true);
  });

  it('uses a default count for a bare ?sample and ignores a bad one', () => {
    expect(parseDebug('?sample').sampleDays).toBe(DEFAULT_SAMPLE_DAYS);
    expect(parseDebug('?sample=0').sampleDays).toBeNull();
    expect(parseDebug('?sample=-2').sampleDays).toBeNull();
    expect(parseDebug('?sample=lots').sampleDays).toBeNull();
  });

  it('ignores an unreadable ?date', () => {
    const options = parseDebug('?date=soon');
    expect(options.date).toBeNull();
    expect(isRehearsal(options)).toBe(false);
  });

  it('reads the flags', () => {
    expect(parseDebug('?kit').kit).toBe(true);
    expect(parseDebug('?play').play).toBe(true);
    expect(parseDebug('?reset').reset).toBe(true);
  });
});

describe('withoutParam', () => {
  it('drops one parameter and keeps the rest', () => {
    expect(withoutParam('?reset&sample=3', 'reset')).toBe('?sample=3');
    expect(withoutParam('?reset', 'reset')).toBe('');
  });
});
