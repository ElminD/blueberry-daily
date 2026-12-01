import { describe, expect, it } from 'vitest';
import { BIRTHDAY, countdownTo, dateForDay, dayNumberFor } from './calendar';

describe('BIRTHDAY', () => {
  it('is Sunday, December 6, 2026', () => {
    expect(BIRTHDAY).toEqual({ year: 2026, month: 12, day: 6 });
    expect(new Date(2026, 11, 6).getDay()).toBe(0);
  });
});

describe('dayNumberFor', () => {
  it('is 0 in the last minute before local midnight on the Birthday', () => {
    expect(dayNumberFor(new Date(2026, 11, 5, 23, 59, 0))).toBe(0);
    expect(dayNumberFor(new Date(2026, 11, 5, 23, 59, 59, 999))).toBe(0);
  });

  it('is 1 at the moment of local midnight on the Birthday', () => {
    expect(dayNumberFor(new Date(2026, 11, 6, 0, 0, 0, 0))).toBe(1);
  });

  it('stays 1 until the end of the Birthday', () => {
    expect(dayNumberFor(new Date(2026, 11, 6, 12, 0, 0))).toBe(1);
    expect(dayNumberFor(new Date(2026, 11, 6, 23, 59, 59, 999))).toBe(1);
  });

  it('is 2 at local midnight on December 7', () => {
    expect(dayNumberFor(new Date(2026, 11, 6, 23, 59, 59, 999))).toBe(1);
    expect(dayNumberFor(new Date(2026, 11, 7, 0, 0, 0, 0))).toBe(2);
  });

  it('is zero or negative before the Birthday', () => {
    expect(dayNumberFor(new Date(2026, 11, 5, 12))).toBe(0);
    expect(dayNumberFor(new Date(2026, 11, 4, 12))).toBe(-1);
    expect(dayNumberFor(new Date(2026, 0, 1))).toBeLessThan(-300);
  });

  it('counts calendar days across month and year ends', () => {
    expect(dayNumberFor(new Date(2026, 11, 31, 12))).toBe(26);
    expect(dayNumberFor(new Date(2027, 0, 1, 0, 0, 0))).toBe(27);
    expect(dayNumberFor(new Date(2027, 11, 6, 12))).toBe(366);
  });

  // The tests cannot force a time zone, so this checks the property that makes
  // daylight-saving changes harmless (the day number follows local calendar
  // dates, not 24-hour steps) on whatever zone the tests run in. In a US zone
  // this covers March 14 and November 7, 2027, when the day is 23 or 25 hours
  // long; in a zone without daylight saving it only checks the plain case.
  it('follows local calendar dates through every day of the next year, whatever the zone does with the clock', () => {
    for (let day = 1; day <= 400; day += 1) {
      const start = dateForDay(day);
      expect(dayNumberFor(start)).toBe(day);
      expect(dayNumberFor(new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12))).toBe(day);
      expect(dayNumberFor(new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999))).toBe(day);
    }
  });

  it('gives the right day numbers around the March 2027 US clock change', () => {
    // March 14, 2027 is day 99: 25 days left in December 2026, plus 31, 28 and 14.
    expect(dayNumberFor(new Date(2027, 2, 13, 23, 59, 59))).toBe(98);
    expect(dayNumberFor(new Date(2027, 2, 14, 0, 0, 0))).toBe(99);
    expect(dayNumberFor(new Date(2027, 2, 14, 12, 0, 0))).toBe(99);
    expect(dayNumberFor(new Date(2027, 2, 15, 0, 0, 0))).toBe(100);
  });
});

describe('dateForDay', () => {
  it('gives local midnight of the Birthday for day 1', () => {
    expect(dateForDay(1)).toEqual(new Date(2026, 11, 6, 0, 0, 0, 0));
  });

  it('gives consecutive local midnights, across a month end', () => {
    expect(dateForDay(2)).toEqual(new Date(2026, 11, 7, 0, 0, 0, 0));
    expect(dateForDay(26)).toEqual(new Date(2026, 11, 31, 0, 0, 0, 0));
    expect(dateForDay(27)).toEqual(new Date(2027, 0, 1, 0, 0, 0, 0));
  });

  it('is always at local midnight, including the days of a clock change', () => {
    for (const day of [98, 99, 100, 335, 336, 337]) {
      const date = dateForDay(day);
      expect([date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds()]).toEqual([0, 0, 0, 0]);
    }
  });

  it('goes before the Birthday for day 0 and below', () => {
    expect(dateForDay(0)).toEqual(new Date(2026, 11, 5, 0, 0, 0, 0));
  });
});

describe('countdownTo', () => {
  it('counts whole days, hours, minutes and seconds to local midnight of the Birthday', () => {
    expect(countdownTo(new Date(2026, 11, 5, 23, 59, 0))).toEqual({ days: 0, hours: 0, minutes: 1, seconds: 0 });
    expect(countdownTo(new Date(2026, 11, 5, 23, 59, 59))).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });
    expect(countdownTo(new Date(2026, 11, 5, 12, 30, 15))).toEqual({ days: 0, hours: 11, minutes: 29, seconds: 45 });
  });

  it('includes days', () => {
    expect(countdownTo(new Date(2026, 11, 3, 0, 0, 0))).toEqual({ days: 3, hours: 0, minutes: 0, seconds: 0 });
    expect(countdownTo(new Date(2026, 11, 2, 22, 15, 5))).toEqual({ days: 3, hours: 1, minutes: 44, seconds: 55 });
  });

  it('rounds down to whole seconds', () => {
    expect(countdownTo(new Date(2026, 11, 5, 23, 59, 58, 400))).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });
  });

  it('is all zero from the moment the Birthday arrives, and after', () => {
    const zero = { days: 0, hours: 0, minutes: 0, seconds: 0 };
    expect(countdownTo(new Date(2026, 11, 6, 0, 0, 0))).toEqual(zero);
    expect(countdownTo(new Date(2026, 11, 6, 9, 0, 0))).toEqual(zero);
    expect(countdownTo(new Date(2027, 5, 1))).toEqual(zero);
  });
});
