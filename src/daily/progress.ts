// The Recipient's progress, kept in localStorage on her phone. The record is
// plain versioned JSON; every update returns a new record. Loading and saving
// never throw.
import { selectResults, type PlayState, type PromptOutcome } from '../game/play';
import type { ScoreBand } from '../game/score';

export const PROGRESS_VERSION = 1;
export const PROGRESS_STORAGE_KEY = 'blueberry-daily:progress';

/** The part of `Storage` the app uses, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Her score for one day: the first completed play. */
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

export interface Progress {
  version: typeof PROGRESS_VERSION;
  greetingSeen: boolean;
  /** First completed result per day, keyed by day number as a string. */
  results: Record<string, DayResult>;
  /** A Level she left part-way, to resume. At most one. */
  inProgress: InProgress | null;
}

export function emptyProgress(): Progress {
  return { version: PROGRESS_VERSION, greetingSeen: false, results: {}, inProgress: null };
}

export function markGreetingSeen(progress: Progress): Progress {
  return progress.greetingSeen ? progress : { ...progress, greetingSeen: true };
}

/** Remembers a Level in progress for a day, replacing any other one. */
export function saveInProgress(progress: Progress, day: number, state: PlayState): Progress {
  return { ...progress, inProgress: { day, state } };
}

/**
 * Records a finished play. The first completed play of a day is her score; a
 * later one is ignored for the score. Either way, a saved in-progress state for
 * that day is cleared. A state that is not finished changes nothing.
 */
export function recordCompletion(progress: Progress, day: number, state: PlayState, completedAt: Date): Progress {
  if (state.phase !== 'finished') return progress;
  const inProgress = progress.inProgress?.day === day ? null : progress.inProgress;
  if (Object.hasOwn(progress.results, String(day))) {
    return inProgress === progress.inProgress ? progress : { ...progress, inProgress };
  }
  const { total, max, band } = selectResults(state);
  const result: DayResult = { total, max, band, outcomes: state.outcomes, completedAt: completedAt.toISOString() };
  return { ...progress, results: { ...progress.results, [String(day)]: result }, inProgress };
}

/** Her saved score for a day, or null if she has not completed it. */
export function resultFor(progress: Progress, day: number): DayResult | null {
  return Object.hasOwn(progress.results, String(day)) ? (progress.results[String(day)] ?? null) : null;
}

/** Day numbers with a saved result, ascending. */
export function completedDays(progress: Progress): number[] {
  return Object.keys(progress.results)
    .map(Number)
    .sort((a, b) => a - b);
}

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

/** Reads progress; missing, corrupt, wrong-version or unavailable storage gives a fresh empty record. */
export function loadProgress(storage: StorageLike | null | undefined): Progress {
  try {
    const raw = storage?.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return emptyProgress();
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== PROGRESS_VERSION) return emptyProgress();
    const results: Record<string, DayResult> = {};
    if (isRecord(data.results)) {
      for (const [key, value] of Object.entries(data.results)) {
        if (/^\d+$/.test(key) && isDayResult(value)) results[key] = value;
      }
    }
    return {
      version: PROGRESS_VERSION,
      greetingSeen: data.greetingSeen === true,
      results,
      inProgress: isInProgress(data.inProgress) ? data.inProgress : null,
    };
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
