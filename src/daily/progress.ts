// The Recipient's progress, kept in localStorage on her phone. The record is
// plain versioned JSON with one section per Game; every update returns a new
// record. Loading and saving never throw.
//
// Version 1 (before Sudoku) held only Rare Answers progress under
// "blueberry-daily:progress". Version 2 lives under its own key; when it is
// missing, the version 1 record is read and carried over. The old key is never
// written or deleted, so an older build of the app still finds its record.
import { selectResults, type PlayState, type PromptOutcome } from '../game/play';
import type { ScoreBand } from '../game/score';
import type { Difficulty } from '../sudoku/difficulty';
import { isSudokuPlayState, type SudokuPlayState } from '../sudoku/play';

export const PROGRESS_VERSION = 2;
export const PROGRESS_STORAGE_KEY = 'blueberry-daily:progress-v2';
/** Where version 1 lived. Read once to migrate, never written. */
export const LEGACY_PROGRESS_STORAGE_KEY = 'blueberry-daily:progress';

/** The part of `Storage` the app uses, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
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

export interface Progress {
  version: typeof PROGRESS_VERSION;
  greetingSeen: boolean;
  rareAnswers: RareAnswersProgress;
  sudoku: SudokuProgress;
}

export function emptyProgress(): Progress {
  return {
    version: PROGRESS_VERSION,
    greetingSeen: false,
    rareAnswers: { results: {}, inProgress: null },
    sudoku: { results: {}, inProgress: {} },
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
  if (Object.hasOwn(results, String(day))) {
    return inProgress === current ? progress : withRareAnswers(progress, { results, inProgress });
  }
  const { total, max, band } = selectResults(state);
  const result: DayResult = { total, max, band, outcomes: state.outcomes, completedAt: completedAt.toISOString() };
  return withRareAnswers(progress, { results: { ...results, [String(day)]: result }, inProgress });
}

/** Her saved Rare Answers score for a day, or null if she has not completed it. */
export function resultFor(progress: Progress, day: number): DayResult | null {
  const { results } = progress.rareAnswers;
  return Object.hasOwn(results, String(day)) ? (results[String(day)] ?? null) : null;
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
  return Object.hasOwn(inProgress, String(day)) ? (inProgress[String(day)] ?? null) : null;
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
  const hadInProgress = Object.hasOwn(inProgress, key);
  if (Object.hasOwn(results, key)) {
    return hadInProgress ? withSudoku(progress, { results, inProgress: restInProgress }) : progress;
  }
  const result: SudokuResult = { elapsedMs: state.elapsedMs, difficulty: state.difficulty, completedAt: completedAt.toISOString() };
  return withSudoku(progress, { results: { ...results, [key]: result }, inProgress: restInProgress });
}

/** Her saved Sudoku result for a day, or null if she has not solved it. */
export function sudokuResultFor(progress: Progress, day: number): SudokuResult | null {
  const { results } = progress.sudoku;
  return Object.hasOwn(results, String(day)) ? (results[String(day)] ?? null) : null;
}

// --- Both Games ---

function sortedDays(record: Record<string, unknown>): number[] {
  return Object.keys(record)
    .map(Number)
    .sort((a, b) => a - b);
}

/** Days on which at least one Game's Level was completed, ascending. This is what the streak counts. */
export function daysWithACompletion(progress: Progress): number[] {
  const days = new Set([...sortedDays(progress.rareAnswers.results), ...sortedDays(progress.sudoku.results)]);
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
