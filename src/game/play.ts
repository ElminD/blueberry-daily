// The play-through of one Level as a pure reducer. The UI owns the clock and
// feeds elapsed time in with `tick` events; nothing here reads the time itself.
// Every state is plain data, so it can be saved with JSON.stringify and
// restored with JSON.parse mid-Level.
import type { Category, Level, Rarity } from '../levels/types';
import { matchAnswer, matchKey, type MatchVia } from './match';
import { levelTotal, maxLevelPoints, maxPromptPoints, pointsFor, scoreBand, type ScoreBand } from './score';

/** Time the Recipient has to answer each Prompt. */
export const PROMPT_TIME_MS = 30_000;

/** How many of the rarest answers the results screen shows for each Prompt. */
export const RARE_ANSWERS_SHOWN = 3;

/**
 * - `answering`: the current Prompt is open and its timer runs.
 * - `outcome`: the current Prompt is decided; the UI shows how it went until `next`.
 * - `finished`: every Prompt is decided.
 */
export type PlayPhase = 'answering' | 'outcome' | 'finished';

export type PromptOutcome =
  | {
      status: 'answered';
      /** Position of the accepted entry in the Prompt's Answer Bank. */
      entryIndex: number;
      /** The accepted answer's display form from the Answer Bank. */
      answer: string;
      /** What the Recipient typed, trimmed. */
      typed: string;
      via: MatchVia;
      rarity: Rarity;
      points: number;
      /** Time left on the clock when the answer was accepted. */
      timeLeftMs: number;
    }
  | { status: 'timed-out'; points: 0 };

/** What the most recent submit that was checked did, so the UI can react even to a repeat. */
export interface LastSubmit {
  result: 'miss' | 'repeat-miss' | 'match';
  /** What the Recipient typed, trimmed. */
  typed: string;
  /** Counts up with every checked submit in the Level, so two identical repeats still differ. */
  seq: number;
}

export interface PlayState {
  level: Level;
  /** Index of the current Prompt (the last one once finished). */
  promptIndex: number;
  phase: PlayPhase;
  /** Time left for the current Prompt. Frozen while an outcome is showing. */
  timeLeftMs: number;
  /** Misses typed for the current Prompt, trimmed, oldest first, without repeats. */
  misses: string[];
  /** One outcome per decided Prompt, in Prompt order. */
  outcomes: PromptOutcome[];
  /** The last submit that was checked for the current Prompt, or null. */
  lastSubmit: LastSubmit | null;
  /** Number of submits checked so far in the Level. */
  submitCount: number;
}

export type PlayEvent =
  | { type: 'submit'; text: string }
  /** Time that passed since the previous tick, measured by the caller. */
  | { type: 'tick'; elapsedMs: number }
  /** Leave the outcome of the Prompt just finished and move on. */
  | { type: 'next' };

export function startLevel(level: Level): PlayState {
  return {
    level,
    promptIndex: 0,
    phase: level.prompts.length === 0 ? 'finished' : 'answering',
    timeLeftMs: PROMPT_TIME_MS,
    misses: [],
    outcomes: [],
    lastSubmit: null,
    submitCount: 0,
  };
}

/**
 * Applies one event. Events that do not apply in the current phase (a submit
 * after the Prompt is decided, a tick while an outcome is showing, `next`
 * while answering) return the same state object unchanged.
 */
export function reduce(state: PlayState, event: PlayEvent): PlayState {
  switch (event.type) {
    case 'submit':
      return submit(state, event.text);
    case 'tick':
      return tick(state, event.elapsedMs);
    case 'next':
      return next(state);
  }
}

function submit(state: PlayState, text: string): PlayState {
  if (state.phase !== 'answering' || state.timeLeftMs <= 0) return state;
  const prompt = state.level.prompts[state.promptIndex];
  if (!prompt) return state;

  const result = matchAnswer(text, prompt.answerBank);
  if (result.status === 'empty') return state;

  const typed = text.trim();
  const seq = state.submitCount + 1;

  if (result.status === 'miss') {
    const key = matchKey(typed);
    const repeat = state.misses.some((miss) => matchKey(miss) === key);
    return {
      ...state,
      misses: repeat ? state.misses : [...state.misses, typed],
      lastSubmit: { result: repeat ? 'repeat-miss' : 'miss', typed, seq },
      submitCount: seq,
    };
  }

  const outcome: PromptOutcome = {
    status: 'answered',
    entryIndex: result.entryIndex,
    answer: result.entry.answer,
    typed,
    via: result.via,
    rarity: result.entry.rarity,
    points: pointsFor(result.entry),
    timeLeftMs: state.timeLeftMs,
  };
  return {
    ...state,
    phase: 'outcome',
    outcomes: [...state.outcomes, outcome],
    lastSubmit: { result: 'match', typed, seq },
    submitCount: seq,
  };
}

function tick(state: PlayState, elapsedMs: number): PlayState {
  if (state.phase !== 'answering') return state;
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return state;

  const timeLeftMs = Math.max(0, state.timeLeftMs - elapsedMs);
  if (timeLeftMs > 0) return { ...state, timeLeftMs };
  return {
    ...state,
    timeLeftMs: 0,
    phase: 'outcome',
    outcomes: [...state.outcomes, { status: 'timed-out', points: 0 }],
  };
}

function next(state: PlayState): PlayState {
  if (state.phase !== 'outcome') return state;
  if (state.promptIndex >= state.level.prompts.length - 1) {
    return { ...state, phase: 'finished' };
  }
  return {
    ...state,
    promptIndex: state.promptIndex + 1,
    phase: 'answering',
    timeLeftMs: PROMPT_TIME_MS,
    misses: [],
    lastSubmit: null,
  };
}

/** One of the rarest answers a Prompt allowed. */
export interface RareAnswer {
  answer: string;
  rarity: Rarity;
  points: number;
}

export interface PromptResult {
  text: string;
  category: Category;
  /** The Prompt's outcome, or null if it has not been decided yet. */
  outcome: PromptOutcome | null;
  /** The accepted answer's display form, or null if timed out or undecided. */
  answer: string | null;
  rarity: Rarity | null;
  points: number;
  maxPoints: number;
  /** Up to three of the rarest answers she could have given instead, rarest first. */
  rarestAnswers: RareAnswer[];
}

export interface LevelResults {
  prompts: PromptResult[];
  total: number;
  max: number;
  band: ScoreBand;
  finished: boolean;
}

/** Everything the results screen needs. Works mid-Level too; undecided Prompts score 0. */
export function selectResults(state: PlayState): LevelResults {
  const prompts = state.level.prompts.map((prompt, index): PromptResult => {
    const outcome = state.outcomes[index] ?? null;
    const answered = outcome?.status === 'answered' ? outcome : null;
    const rarestAnswers = prompt.answerBank
      .map((entry, entryIndex) => ({ entry, entryIndex }))
      .filter(({ entryIndex }) => entryIndex !== answered?.entryIndex)
      .sort((a, b) => b.entry.rarity - a.entry.rarity || a.entryIndex - b.entryIndex)
      .slice(0, RARE_ANSWERS_SHOWN)
      .map(({ entry }) => ({ answer: entry.answer, rarity: entry.rarity, points: pointsFor(entry) }));
    return {
      text: prompt.text,
      category: prompt.category,
      outcome,
      answer: answered?.answer ?? null,
      rarity: answered?.rarity ?? null,
      points: outcome?.points ?? 0,
      maxPoints: maxPromptPoints(prompt),
      rarestAnswers,
    };
  });
  const total = levelTotal(state.outcomes);
  const max = maxLevelPoints(state.level);
  return { prompts, total, max, band: scoreBand(total, max), finished: state.phase === 'finished' };
}
