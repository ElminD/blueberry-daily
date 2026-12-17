// The Recipient's progress, kept in localStorage on her phone. The record is
// plain versioned JSON with one section per Game; every update returns a new
// record. Loading and saving never throw.
//
// Version 1 (before Sudoku) held only Rare Answers progress under
// "blueberry-daily:progress". Version 2 lives under its own key; when it is
// missing, the version 1 record is read and carried over. The old key is never
// written or deleted, so an older build of the app still finds its record.
//
// Blueberry's Word, Where's Blueberry? and The Blueberry Show joined later in version 2: a record
// without their sections loads with them empty. Their part-played Levels are
// kept by each Game under its own per-day key (see src/app/gameSaves.ts); only
// completions live here.
import { selectResults, type PlayState, type PromptOutcome } from '../game/play';
import type { ScoreBand } from '../game/score';
import { GAME_SCORES } from '../games/scores';
import type { MapPlaceResult } from '../map/types';
import type { ShowResult } from '../show/play';
import type { Difficulty } from '../sudoku/difficulty';
import { isSudokuPlayState, type SudokuPlayState } from '../sudoku/play';
import type { WordResult } from '../word/rules';

/** Object.hasOwn, which iPhones before iOS 15.4 do not have. */
const hasOwn = (record: object, key: string) => Object.prototype.hasOwnProperty.call(record, key);

export const PROGRESS_VERSION = 2;
export const PROGRESS_STORAGE_KEY = 'blueberry-daily:progress-v2';
/** Where version 1 lived. Read once to migrate, never written. */
export const LEGACY_PROGRESS_STORAGE_KEY = 'blueberry-daily:progress';

/** The part of `Storage` the app uses, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  /** Used for the Games that keep their own part-played saves. */
  removeItem?(key: string): void;
}

/** Her Rare Answers score for one day: the first completed play. */
export interface DayResult {
  total: number;
  max: number;
  band: ScoreBand;
  /** One outcome per Prompt in Prompt order, enough to redraw the results screen. */
  outcomes: PromptOutcome[];
  /** When the Level was completed, as an ISO 8601 string. */
  completedAt: string;
}

export interface InProgress {
  day: number;
  state: PlayState;
}

/** Her Sudoku result for one day: the first solve. */
export interface SudokuResult {
  elapsedMs: number;
  difficulty: Difficulty;
  /** When it was solved, as an ISO 8601 string. */
  completedAt: string;
}

export interface RareAnswersProgress {
  /** First completed result per day, keyed by day number as a string. */
  results: Record<string, DayResult>;
  /** A Level she left part-way, to resume. At most one. */
  inProgress: InProgress | null;
}

export interface SudokuProgress {
  /** First solve per day, keyed by day number as a string. */
  results: Record<string, SudokuResult>;
  /** Part-solved grids by day, so any day (today, an earlier one, a replay) picks up where she left it. */
  inProgress: Record<string, SudokuPlayState>;
}

/** Her Blueberry's Word result for one day: the first finished play. */
export interface WordDayResult {
  answer: string;
  /** Her guesses, oldest first, to redraw the little grid on the results. */
  guesses: string[];
  solved: boolean;
  guessesUsed: number;
  hintUsed: boolean;
  band: ScoreBand;
  /** When it was finished, as an ISO 8601 string. */
  completedAt: string;
}

/** Her Where's Blueberry? result for one day: the first finished play. */
export interface MapDayResult {
  total: number;
  max: number;
  band: ScoreBand;
  /** Each place with her guess, distance and points, to redraw the results. */
  places: MapPlaceResult[];
  /** When it was finished, as an ISO 8601 string. */
  completedAt: string;
}

/** Her Blueberry Show result for one day: the first finished play, as the Game reports it, plus when. */
export type ShowDayResult = ShowResult & { completedAt: string };

/** The result of one of the games in src/games/ for one day: the first finished play. `detail` is the game's own. */
export interface GameDayResult {
  detail: unknown;
  /** When it was finished, as an ISO 8601 string. */
  completedAt: string;
}

/** A Game whose part-played Levels are saved elsewhere: only its first completions, by day. */
export interface ResultsOnly<R> {
  results: Record<string, R>;
}

export interface Progress {
  version: typeof PROGRESS_VERSION;
  greetingSeen: boolean;
  rareAnswers: RareAnswersProgress;
  sudoku: SudokuProgress;
  word: ResultsOnly<WordDayResult>;
  map: ResultsOnly<MapDayResult>;
  show: ResultsOnly<ShowDayResult>;
  /** The games in src/games/, by id. A game she has never finished has no entry. */
  games: Record<string, ResultsOnly<GameDayResult>>;
}

export function emptyProgress(): Progress {
  return {
    version: PROGRESS_VERSION,
    greetingSeen: false,
    rareAnswers: { results: {}, inProgress: null },
    sudoku: { results: {}, inProgress: {} },
    word: { results: {} },
    map: { results: {} },
    show: { results: {} },
    games: {},
  };
}

export function markGreetingSeen(progress: Progress): Progress {
  return progress.greetingSeen ? progress : { ...progress, greetingSeen: true };
}

// --- Rare Answers ---

function withRareAnswers(progress: Progress, rareAnswers: RareAnswersProgress): Progress {
  return { ...progress, rareAnswers };
}

/** Remembers a Rare Answers Level in progress for a day, replacing any other one. */
export function saveInProgress(progress: Progress, day: number, state: PlayState): Progress {
  return withRareAnswers(progress, { ...progress.rareAnswers, inProgress: { day, state } });
}

/**
 * Records a finished Rare Answers play. The first completed play of a day is
 * her score; a later one is ignored for the score. Either way, a saved
 * in-progress state for that day is cleared. A state that is not finished
 * changes nothing.
 */
export function recordCompletion(progress: Progress, day: number, state: PlayState, completedAt: Date): Progress {
  if (state.phase !== 'finished') return progress;
  const { results, inProgress: current } = progress.rareAnswers;
  const inProgress = current?.day === day ? null : current;
  if (hasOwn(results, String(day))) {
    return inProgress === current ? progress : withRareAnswers(progress, { results, inProgress });
  }
  const { total, max, band } = selectResults(state);
  const result: DayResult = { total, max, band, outcomes: state.outcomes, completedAt: completedAt.toISOString() };
  return withRareAnswers(progress, { results: { ...results, [String(day)]: result }, inProgress });
}

/** Her saved Rare Answers score for a day, or null if she has not completed it. */
export function resultFor(progress: Progress, day: number): DayResult | null {
  const { results } = progress.rareAnswers;
  return hasOwn(results, String(day)) ? (results[String(day)] ?? null) : null;
}

/** Day numbers with a saved Rare Answers result, ascending. */
export function completedDays(progress: Progress): number[] {
  return sortedDays(progress.rareAnswers.results);
}

// --- Sudoku ---

function withSudoku(progress: Progress, sudoku: SudokuProgress): Progress {
  return { ...progress, sudoku };
}

/** Remembers a part-solved Sudoku for a day. */
export function saveSudokuInProgress(progress: Progress, day: number, state: SudokuPlayState): Progress {
  if (state.phase === 'finished') return progress;
  const { sudoku } = progress;
  return withSudoku(progress, { ...sudoku, inProgress: { ...sudoku.inProgress, [String(day)]: state } });
}

/** The part-solved Sudoku saved for a day, or null. */
export function sudokuInProgressFor(progress: Progress, day: number): SudokuPlayState | null {
  const { inProgress } = progress.sudoku;
  return hasOwn(inProgress, String(day)) ? (inProgress[String(day)] ?? null) : null;
}

/**
 * Records a solved Sudoku. The first solve of a day is her result; a replay
 * never changes it. Either way the day's part-solved grid is cleared.
 */
export function recordSudokuCompletion(progress: Progress, day: number, state: SudokuPlayState, completedAt: Date): Progress {
  if (state.phase !== 'finished') return progress;
  const key = String(day);
  const { results, inProgress } = progress.sudoku;
  const { [key]: _cleared, ...restInProgress } = inProgress;
  const hadInProgress = hasOwn(inProgress, key);
  if (hasOwn(results, key)) {
    return hadInProgress ? withSudoku(progress, { results, inProgress: restInProgress }) : progress;
  }
  const result: SudokuResult = { elapsedMs: state.elapsedMs, difficulty: state.difficulty, completedAt: completedAt.toISOString() };
  return withSudoku(progress, { results: { ...results, [key]: result }, inProgress: restInProgress });
}

/** Her saved Sudoku result for a day, or null if she has not solved it. */
export function sudokuResultFor(progress: Progress, day: number): SudokuResult | null {
  const { results } = progress.sudoku;
  return hasOwn(results, String(day)) ? (results[String(day)] ?? null) : null;
}

// --- Blueberry's Word and Where's Blueberry? ---

/** The results with `entry` for the day, or null if the day already has one (the first completion wins). */
function withFirst<R>(results: Record<string, R>, day: number, entry: R): Record<string, R> | null {
  return hasOwn(results, String(day)) ? null : { ...results, [String(day)]: entry };
}

function entryFor<R>(results: Record<string, R>, day: number): R | null {
  return hasOwn(results, String(day)) ? (results[String(day)] ?? null) : null;
}

/** Records a finished Blueberry's Word. The first finish of a day is her result; a replay never changes it. */
export function recordWordCompletion(
  progress: Progress,
  day: number,
  result: WordResult,
  guesses: readonly string[],
  completedAt: Date,
): Progress {
  const entry: WordDayResult = {
    answer: result.answer,
    guesses: [...guesses],
    solved: result.solved,
    guessesUsed: result.guessesUsed,
    hintUsed: result.hintUsed,
    band: result.band,
    completedAt: completedAt.toISOString(),
  };
  const results = withFirst(progress.word.results, day, entry);
  return results ? { ...progress, word: { results } } : progress;
}

/** Her saved Blueberry's Word result for a day, or null if she has not finished it. */
export function wordResultFor(progress: Progress, day: number): WordDayResult | null {
  return entryFor(progress.word.results, day);
}

/** Records a finished Where's Blueberry? Level. The first finish of a day is her score; a replay never changes it. */
export function recordMapCompletion(
  progress: Progress,
  day: number,
  result: { total: number; max: number; band: ScoreBand; places: readonly MapPlaceResult[] },
  completedAt: Date,
): Progress {
  const entry: MapDayResult = {
    total: result.total,
    max: result.max,
    band: result.band,
    places: [...result.places],
    completedAt: completedAt.toISOString(),
  };
  const results = withFirst(progress.map.results, day, entry);
  return results ? { ...progress, map: { results } } : progress;
}

/** Her saved Where's Blueberry? score for a day, or null if she has not finished it. */
export function mapResultFor(progress: Progress, day: number): MapDayResult | null {
  return entryFor(progress.map.results, day);
}

/** Records a finished Blueberry Show. The first finish of a day is her score; a replay never changes it. */
export function recordShowCompletion(progress: Progress, day: number, result: ShowResult, completedAt: Date): Progress {
  const results = withFirst(progress.show.results, day, { ...result, completedAt: completedAt.toISOString() });
  return results ? { ...progress, show: { results } } : progress;
}

/** Her saved Blueberry Show score for a day, or null if she has not finished it. */
export function showResultFor(progress: Progress, day: number): ShowDayResult | null {
  return entryFor(progress.show.results, day);
}

// --- The games in src/games/ ---

/** Records a finished play. The first finish of a day is her result; a replay never changes it. */
export function recordGameCompletion(progress: Progress, id: string, day: number, detail: unknown, completedAt: Date): Progress {
  const results = withFirst(progress.games[id]?.results ?? {}, day, { detail, completedAt: completedAt.toISOString() });
  return results ? { ...progress, games: { ...progress.games, [id]: { results } } } : progress;
}

/** Her saved result for a day, or null if she has not finished it. */
export function gameResultFor(progress: Progress, id: string, day: number): GameDayResult | null {
  return entryFor(progress.games[id]?.results ?? {}, day);
}

// --- All Games ---

function sortedDays(record: Record<string, unknown>): number[] {
  return Object.keys(record)
    .map(Number)
    .sort((a, b) => a - b);
}

/** Days on which at least one Game's Level was completed, ascending. This is what the streak counts. */
export function daysWithACompletion(progress: Progress): number[] {
  const days = new Set([
    ...sortedDays(progress.rareAnswers.results),
    ...sortedDays(progress.sudoku.results),
    ...sortedDays(progress.word.results),
    ...sortedDays(progress.map.results),
    ...sortedDays(progress.show.results),
    ...Object.values(progress.games).flatMap((game) => sortedDays(game.results)),
  ]);
  return [...days].sort((a, b) => a - b);
}

// --- Loading and saving ---

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDayResult(value: unknown): value is DayResult {
  return (
    isRecord(value) &&
    typeof value.total === 'number' &&
    typeof value.max === 'number' &&
    (value.band === 'low' || value.band === 'good' || value.band === 'great') &&
    Array.isArray(value.outcomes) &&
    typeof value.completedAt === 'string'
  );
}

function isInProgress(value: unknown): value is InProgress {
  return (
    isRecord(value) &&
    typeof value.day === 'number' &&
    isRecord(value.state) &&
    isRecord(value.state.level) &&
    Array.isArray(value.state.level.prompts) &&
    Array.isArray(value.state.outcomes) &&
    typeof value.state.phase === 'string' &&
    typeof value.state.promptIndex === 'number' &&
    typeof value.state.timeLeftMs === 'number'
  );
}

function isSudokuResult(value: unknown): value is SudokuResult {
  return (
    isRecord(value) &&
    typeof value.elapsedMs === 'number' &&
    (value.difficulty === 'easy' || value.difficulty === 'medium' || value.difficulty === 'hard') &&
    typeof value.completedAt === 'string'
  );
}

const BANDS: readonly unknown[] = ['low', 'good', 'great'];

function isWordDayResult(value: unknown): value is WordDayResult {
  return (
    isRecord(value) &&
    typeof value.answer === 'string' &&
    Array.isArray(value.guesses) &&
    value.guesses.every((guess) => typeof guess === 'string') &&
    typeof value.solved === 'boolean' &&
    typeof value.guessesUsed === 'number' &&
    typeof value.hintUsed === 'boolean' &&
    BANDS.includes(value.band) &&
    typeof value.completedAt === 'string'
  );
}

function isLonLat(value: unknown): value is { lon: number; lat: number } {
  return isRecord(value) && typeof value.lon === 'number' && typeof value.lat === 'number';
}

function isMapPlaceResult(value: unknown): value is MapPlaceResult {
  return (
    isRecord(value) &&
    isLonLat(value.place) &&
    typeof (value.place as Record<string, unknown>).name === 'string' &&
    isLonLat(value.guess) &&
    typeof value.distanceKm === 'number' &&
    typeof value.points === 'number'
  );
}

function isMapDayResult(value: unknown): value is MapDayResult {
  return (
    isRecord(value) &&
    typeof value.total === 'number' &&
    typeof value.max === 'number' &&
    BANDS.includes(value.band) &&
    Array.isArray(value.places) &&
    value.places.every(isMapPlaceResult) &&
    typeof value.completedAt === 'string'
  );
}

function isShowDayResult(value: unknown): value is ShowDayResult {
  return (
    isRecord(value) &&
    typeof value.day === 'number' &&
    typeof value.score === 'number' &&
    typeof value.boardScore === 'number' &&
    typeof value.boardMax === 'number' &&
    typeof value.maxPossible === 'number' &&
    BANDS.includes(value.band) &&
    typeof value.correctCount === 'number' &&
    Array.isArray(value.clues) &&
    value.clues.every((clue) => isRecord(clue) && typeof clue.column === 'number' && typeof clue.row === 'number' && typeof clue.correct === 'boolean') &&
    isRecord(value.final) &&
    typeof value.final.wager === 'number' &&
    typeof value.final.correct === 'boolean' &&
    typeof value.completedAt === 'string'
  );
}

/** A results-only section. Missing (a version 2 record from before the Game existed) reads as empty. */
function readResultsOnly<R>(value: unknown, check: (entry: unknown) => entry is R): ResultsOnly<R> {
  return { results: byDay(isRecord(value) ? value.results : undefined, check) };
}

/** The games this build knows, each result checked by its own game. */
function readGames(value: unknown): Progress['games'] {
  const games: Progress['games'] = {};
  if (!isRecord(value)) return games;
  for (const { id, read } of GAME_SCORES) {
    const { results } = readResultsOnly(
      hasOwn(value, id) ? value[id] : undefined,
      (entry): entry is GameDayResult => isRecord(entry) && typeof entry.completedAt === 'string' && read(entry.detail) !== null,
    );
    if (Object.keys(results).length > 0) games[id] = { results };
  }
  return games;
}

/** Keeps only entries keyed by a day number whose value passes the check. */
function byDay<T>(value: unknown, check: (entry: unknown) => entry is T): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isRecord(value)) return out;
  for (const [key, entry] of Object.entries(value)) {
    if (/^\d+$/.test(key) && check(entry)) out[key] = entry;
  }
  return out;
}

function readRareAnswers(data: Record<string, unknown>): RareAnswersProgress {
  return {
    results: byDay(data.results, isDayResult),
    inProgress: isInProgress(data.inProgress) ? data.inProgress : null,
  };
}

function readJson(storage: StorageLike, key: string): Record<string, unknown> | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * Reads progress. A version 2 record wins; without one, a version 1 record is
 * carried over (her Rare Answers scores, part-played Level and greeting). Missing,
 * corrupt, unknown-version or unavailable storage gives a fresh empty record.
 */
export function loadProgress(storage: StorageLike | null | undefined): Progress {
  try {
    if (!storage) return emptyProgress();
    const current = readJson(storage, PROGRESS_STORAGE_KEY);
    if (current) {
      if (current.version !== PROGRESS_VERSION) return emptyProgress();
      const sudoku = isRecord(current.sudoku) ? current.sudoku : {};
      return {
        version: PROGRESS_VERSION,
        greetingSeen: current.greetingSeen === true,
        rareAnswers: readRareAnswers(isRecord(current.rareAnswers) ? current.rareAnswers : {}),
        sudoku: { results: byDay(sudoku.results, isSudokuResult), inProgress: byDay(sudoku.inProgress, isSudokuPlayState) },
        word: readResultsOnly(current.word, isWordDayResult),
        map: readResultsOnly(current.map, isMapDayResult),
        show: readResultsOnly(current.show, isShowDayResult),
        games: readGames(current.games),
      };
    }
    const legacy = readJson(storage, LEGACY_PROGRESS_STORAGE_KEY);
    if (legacy && legacy.version === 1) {
      return { ...emptyProgress(), greetingSeen: legacy.greetingSeen === true, rareAnswers: readRareAnswers(legacy) };
    }
    return emptyProgress();
  } catch {
    return emptyProgress();
  }
}

/** Writes progress. Returns false if the write failed (full, blocked or missing storage). */
export function saveProgress(storage: StorageLike | null | undefined, progress: Progress): boolean {
  try {
    if (!storage) return false;
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
