// Calendar maths for the daily schedule. All dates are the Recipient's local
// calendar dates, never UTC and never 24-hour steps, so a daylight-saving
// change cannot shift when a Daily Level unlocks. Nothing here reads the clock.

/** The Birthday: Sunday, December 6, 2026. Day 1 is this date. */
export const BIRTHDAY = { year: 2026, month: 12, day: 6 } as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * The Daily Level day number for a moment: 1 on the Birthday (from local
 * midnight), 2 the next local day, and so on. 0 or negative before the Birthday.
 *
 * Both dates are mapped to UTC midnight of their local year/month/day, so every
 * calendar day is exactly 24 hours long whatever the local clock does.
 */
export function dayNumberFor(now: Date): number {
  const birthday = Date.UTC(BIRTHDAY.year, BIRTHDAY.month - 1, BIRTHDAY.day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return 1 + Math.round((today - birthday) / MS_PER_DAY);
}

/** Local midnight at which the Daily Level for a day number unlocks. Day 1 is the Birthday. */
export function dateForDay(day: number): Date {
  return new Date(BIRTHDAY.year, BIRTHDAY.month - 1, BIRTHDAY.day + day - 1, 0, 0, 0, 0);
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Whole days, hours, minutes and seconds until local midnight of the Birthday. All zero once it has arrived. */
export function countdownTo(now: Date): Countdown {
  const remainingMs = dateForDay(1).getTime() - now.getTime();
  if (remainingMs <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const totalSeconds = Math.floor(remainingMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}
