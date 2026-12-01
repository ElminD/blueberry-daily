// What the app should show right now, as plain data the UI can switch on.
import type { Level } from '../levels/types';
import type { PlayState } from '../game/play';
import { countdownTo, dayNumberFor, type Countdown } from './calendar';
import { completedDays, resultFor, type DayResult, type Progress } from './progress';

/** An earlier Daily Level she can replay, with her saved score if she has one. */
export interface ReplayableDay {
  day: number;
  level: Level;
  result: DayResult | null;
}

interface OnOrAfterBirthday {
  /** Today's day number (1 or more). */
  day: number;
  /** Earlier Daily Levels that exist, oldest first. */
  replayable: ReplayableDay[];
}

export interface CountdownToday {
  kind: 'countdown';
  countdown: Countdown;
}

export interface PlayToday extends OnOrAfterBirthday {
  kind: 'play';
  level: Level;
  /** A part-played Level for today to resume, or null to start fresh. */
  resume: PlayState | null;
}

export interface DoneToday extends OnOrAfterBirthday {
  kind: 'done';
  level: Level;
  result: DayResult;
}

/** No Daily Level for today: show the Napping Screen. */
export interface NappingToday extends OnOrAfterBirthday {
  kind: 'napping';
}

export type AfterGreeting = PlayToday | DoneToday | NappingToday;

/** The Birthday Greeting is due; `then` is what shows once she dismisses it. */
export interface GreetingToday extends OnOrAfterBirthday {
  kind: 'greeting';
  then: AfterGreeting;
}

export type Today = CountdownToday | GreetingToday | AfterGreeting;

export interface TodayInput {
  now: Date;
  levels: ReadonlyMap<number, Level>;
  progress: Progress;
}

export function resolveToday({ now, levels, progress }: TodayInput): Today {
  const day = dayNumberFor(now);
  if (day < 1) return { kind: 'countdown', countdown: countdownTo(now) };

  const replayable: ReplayableDay[] = [...levels.entries()]
    .filter(([levelDay]) => levelDay < day)
    .sort(([a], [b]) => a - b)
    .map(([levelDay, level]) => ({ day: levelDay, level, result: resultFor(progress, levelDay) }));
  const base = { day, replayable };

  const level = levels.get(day);
  let after: AfterGreeting;
  if (!level) {
    after = { kind: 'napping', ...base };
  } else {
    const result = resultFor(progress, day);
    if (result) {
      after = { kind: 'done', ...base, level, result };
    } else {
      const resume = progress.inProgress?.day === day ? progress.inProgress.state : null;
      after = { kind: 'play', ...base, level, resume };
    }
  }

  return progress.greetingSeen ? after : { kind: 'greeting', ...base, then: after };
}

/**
 * Consecutive completed days ending today, or ending yesterday if today is not
 * completed yet (so the streak is still alive until today ends). 0 if neither.
 */
export function currentStreak(progress: Progress, todayDay: number): number {
  const done = new Set(completedDays(progress));
  let day = done.has(todayDay) ? todayDay : todayDay - 1;
  let streak = 0;
  while (day >= 1 && done.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
