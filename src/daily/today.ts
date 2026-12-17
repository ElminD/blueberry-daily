// What the app should show right now, as plain data the UI can switch on.
import type { Level } from '../levels/types';
import type { PlayState } from '../game/play';
import type { SudokuPlayState } from '../sudoku/play';
import type { SudokuLevel } from '../sudoku/types';
import { countdownTo, dayNumberFor, type Countdown } from './calendar';
import {
  daysWithACompletion,
  gameResultFor,
  mapResultFor,
  showResultFor,
  resultFor,
  sudokuInProgressFor,
  sudokuResultFor,
  wordResultFor,
  type DayResult,
  type GameDayResult,
  type MapDayResult,
  type Progress,
  type ShowDayResult,
  type SudokuResult,
  type WordDayResult,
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

/**
 * A Game whose Levels load only when played and which keeps its own part-played
 * saves (Blueberry's Word, Where's Blueberry?, The Blueberry Show). The app says which days have a
 * Level and which have a save; completions come from the progress record.
 */
export interface DaySource {
  /** A Level exists for the day. */
  has(day: number): boolean;
  /** A part-played Level is saved for the day. */
  started(day: number): boolean;
}

/** Where such a Game stands today. */
export type SavedGameToday<R> =
  | { kind: 'napping' }
  | { kind: 'play'; started: boolean }
  | { kind: 'done'; result: R };

/** An earlier day of such a Game, with her saved result if she has one. */
export interface ReplayableSavedDay<R> {
  day: number;
  result: R | null;
  started: boolean;
}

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
  word: SavedGameToday<WordDayResult>;
  wordReplayable: ReplayableSavedDay<WordDayResult>[];
  map: SavedGameToday<MapDayResult>;
  mapReplayable: ReplayableSavedDay<MapDayResult>[];
  show: SavedGameToday<ShowDayResult>;
  showReplayable: ReplayableSavedDay<ShowDayResult>[];
  /** The games in src/games/, by id. `today` is null before a game's first day: it does not show at all. */
  games: Record<string, { today: SavedGameToday<GameDayResult> | null; earlier: ReplayableSavedDay<GameDayResult>[] }>;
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
  /** Blueberry's Word days and saves. None if left out. */
  word?: DaySource;
  /** Where's Blueberry? days and saves. None if left out. */
  map?: DaySource;
  /** The Blueberry Show days and saves. None if left out. */
  show?: DaySource;
  /** The games in src/games/, by id. None if left out. */
  games?: Readonly<Record<string, DaySource & { firstDay: number }>>;
  progress: Progress;
}

const NO_SUDOKU: ReadonlyMap<number, SudokuLevel> = new Map();
const NO_DAYS: DaySource = { has: () => false, started: () => false };

function savedGameToday<R>(source: DaySource, day: number, result: R | null): SavedGameToday<R> {
  if (!source.has(day)) return { kind: 'napping' };
  return result ? { kind: 'done', result } : { kind: 'play', started: source.started(day) };
}

function savedGameEarlier<R>(source: DaySource, today: number, resultOn: (day: number) => R | null): ReplayableSavedDay<R>[] {
  const days: ReplayableSavedDay<R>[] = [];
  for (let day = 1; day < today; day += 1) {
    if (source.has(day)) days.push({ day, result: resultOn(day), started: source.started(day) });
  }
  return days;
}

/** Earlier days of a Game that have a Level, oldest first. */
function earlierDays<L>(levels: ReadonlyMap<number, L>, today: number): [number, L][] {
  return [...levels.entries()].filter(([day]) => day < today).sort(([a], [b]) => a - b);
}

/** The saved part-solved grid for a day, if it belongs to this Level (an edited Level file starts fresh). */
export function sudokuResumeFor(progress: Progress, level: SudokuLevel): SudokuPlayState | null {
  const saved = sudokuInProgressFor(progress, level.day);
  return saved && saved.givens === level.givens.replace(/\./g, '0') ? saved : null;
}

export function resolveToday({ now, levels, sudokuLevels = NO_SUDOKU, word = NO_DAYS, map = NO_DAYS, show = NO_DAYS, games = {}, progress }: TodayInput): Today {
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
    word: savedGameToday(word, day, wordResultFor(progress, day)),
    wordReplayable: savedGameEarlier(word, day, (d) => wordResultFor(progress, d)),
    map: savedGameToday(map, day, mapResultFor(progress, day)),
    mapReplayable: savedGameEarlier(map, day, (d) => mapResultFor(progress, d)),
    show: savedGameToday(show, day, showResultFor(progress, day)),
    showReplayable: savedGameEarlier(show, day, (d) => showResultFor(progress, d)),
    games: Object.fromEntries(
      Object.entries(games).map(([id, source]) => [
        id,
        {
          today: day < source.firstDay ? null : savedGameToday(source, day, gameResultFor(progress, id, day)),
          earlier: savedGameEarlier(source, day, (d) => gameResultFor(progress, id, d)),
        },
      ]),
    ),
  };
  return progress.greetingSeen ? home : { kind: 'greeting', day, then: home };
}

/** True when no Game has a Daily Level today: the whole home is the Napping Screen. */
export function allNapping(home: HomeToday): boolean {
  return [home.rareAnswers, home.sudoku, home.word, home.map, home.show].every((game) => game.kind === 'napping');
}

/**
 * Consecutive days with at least one Game's Daily Level completed, ending today,
 * or ending yesterday if today has none yet (so the streak is still alive until
 * today ends). 0 if none.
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
