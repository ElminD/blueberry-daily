// What the app should show right now, as plain data the UI can switch on.
import type { Level } from '../levels/types';
import type { PlayState } from '../game/play';
import type { SudokuPlayState } from '../sudoku/play';
import type { SudokuLevel } from '../sudoku/types';
import { countdownTo, dayNumberFor, type Countdown } from './calendar';
import {
  daysWithACompletion,
  resultFor,
  sudokuInProgressFor,
  sudokuResultFor,
  type DayResult,
  type Progress,
  type SudokuResult,
} from './progress';

/** An earlier Rare Answers Daily Level she can replay, with her saved score if she has one. */
export interface ReplayableDay {
  day: number;
  level: Level;
  result: DayResult | null;
}

/** An earlier Sudoku Daily Level she can replay, with her saved result if she has one. */
export interface ReplayableSudokuDay {
  day: number;
  level: SudokuLevel;
  result: SudokuResult | null;
  /** A part-solved grid is saved for the day. */
  started: boolean;
}

/** Where one Game stands today. */
export type GameToday<L, R, S> =
  /** No Daily Level for this Game today. */
  | { kind: 'napping' }
  /** Not finished yet; `resume` is a part-played state to continue, or null to start fresh. */
  | { kind: 'play'; level: L; resume: S | null }
  | { kind: 'done'; level: L; result: R };

export type RareAnswersToday = GameToday<Level, DayResult, PlayState>;
export type SudokuToday = GameToday<SudokuLevel, SudokuResult, SudokuPlayState>;

export interface CountdownToday {
  kind: 'countdown';
  countdown: Countdown;
}

/** On or after the Birthday: each Game's Daily Level and the earlier ones. */
export interface HomeToday {
  kind: 'home';
  /** Today's day number (1 or more). */
  day: number;
  rareAnswers: RareAnswersToday;
  sudoku: SudokuToday;
  /** Earlier Rare Answers Daily Levels that exist, oldest first. */
  replayable: ReplayableDay[];
  /** Earlier Sudoku Daily Levels that exist, oldest first. */
  sudokuReplayable: ReplayableSudokuDay[];
}

/** The Birthday Greeting is due; `then` is what shows once she dismisses it. */
export interface GreetingToday {
  kind: 'greeting';
  day: number;
  then: HomeToday;
}

export type Today = CountdownToday | GreetingToday | HomeToday;

export interface TodayInput {
  now: Date;
  levels: ReadonlyMap<number, Level>;
  /** Sudoku Levels by day. None if left out. */
  sudokuLevels?: ReadonlyMap<number, SudokuLevel>;
  progress: Progress;
}

const NO_SUDOKU: ReadonlyMap<number, SudokuLevel> = new Map();

/** Earlier days of a Game that have a Level, oldest first. */
function earlierDays<L>(levels: ReadonlyMap<number, L>, today: number): [number, L][] {
  return [...levels.entries()].filter(([day]) => day < today).sort(([a], [b]) => a - b);
}

/** The saved part-solved grid for a day, if it belongs to this Level (an edited Level file starts fresh). */
export function sudokuResumeFor(progress: Progress, level: SudokuLevel): SudokuPlayState | null {
  const saved = sudokuInProgressFor(progress, level.day);
  return saved && saved.givens === level.givens.replace(/\./g, '0') ? saved : null;
}

export function resolveToday({ now, levels, sudokuLevels = NO_SUDOKU, progress }: TodayInput): Today {
  const day = dayNumberFor(now);
  if (day < 1) return { kind: 'countdown', countdown: countdownTo(now) };

  const level = levels.get(day);
  const rareAnswersResult = resultFor(progress, day);
  const rareAnswers: RareAnswersToday = !level
    ? { kind: 'napping' }
    : rareAnswersResult
      ? { kind: 'done', level, result: rareAnswersResult }
      : { kind: 'play', level, resume: progress.rareAnswers.inProgress?.day === day ? progress.rareAnswers.inProgress.state : null };

  const sudokuLevel = sudokuLevels.get(day);
  const sudokuResult = sudokuResultFor(progress, day);
  const sudoku: SudokuToday = !sudokuLevel
    ? { kind: 'napping' }
    : sudokuResult
      ? { kind: 'done', level: sudokuLevel, result: sudokuResult }
      : { kind: 'play', level: sudokuLevel, resume: sudokuResumeFor(progress, sudokuLevel) };

  const home: HomeToday = {
    kind: 'home',
    day,
    rareAnswers,
    sudoku,
    replayable: earlierDays(levels, day).map(([d, l]) => ({ day: d, level: l, result: resultFor(progress, d) })),
    sudokuReplayable: earlierDays(sudokuLevels, day).map(([d, l]) => ({
      day: d,
      level: l,
      result: sudokuResultFor(progress, d),
      started: sudokuResumeFor(progress, l) !== null,
    })),
  };
  return progress.greetingSeen ? home : { kind: 'greeting', day, then: home };
}

/** True when no Game has a Daily Level today: the whole home is the Napping Screen. */
export function allNapping(home: HomeToday): boolean {
  return home.rareAnswers.kind === 'napping' && home.sudoku.kind === 'napping';
}

/**
 * Consecutive days with at least one Game's Daily Level completed, ending today,
 * or ending yesterday if today has none yet (so the streak is still alive until
 * today ends). 0 if neither.
 */
export function currentStreak(progress: Progress, todayDay: number): number {
  const done = new Set(daysWithACompletion(progress));
  let day = done.has(todayDay) ? todayDay : todayDay - 1;
  let streak = 0;
  while (day >= 1 && done.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
