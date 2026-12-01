import { describe, expect, it } from 'vitest';
import { selectResults } from '../game/play';
import { makeLevel } from '../levels/test-level';
import { emptyProgress, recordCompletion, resultFor } from './progress';
import { resultsForDay } from './results';
import { playThrough } from './test-helpers';

describe('resultsForDay', () => {
  it('redraws the same results the finished play showed', () => {
    const level = makeLevel(2);
    const finished = playThrough(level, 10);
    const progress = recordCompletion(emptyProgress(), 2, finished, new Date(2026, 11, 7, 20));
    expect(resultsForDay(level, resultFor(progress, 2)!)).toEqual(selectResults(finished));
  });

  it('keeps the saved total and band, and marks the results finished', () => {
    const level = makeLevel(1);
    const progress = recordCompletion(emptyProgress(), 1, playThrough(level, 0), new Date(2026, 11, 6, 20));
    const saved = resultFor(progress, 1)!;
    const results = resultsForDay(level, saved);
    expect(results.total).toBe(saved.total);
    expect(results.max).toBe(saved.max);
    expect(results.band).toBe(saved.band);
    expect(results.finished).toBe(true);
    expect(results.prompts).toHaveLength(7);
    expect(results.prompts[0]!.answer).toBe('Labrador Retriever');
  });

  it('survives a JSON round trip through storage', () => {
    const level = makeLevel(1);
    const progress = recordCompletion(emptyProgress(), 1, playThrough(level, 6), new Date(2026, 11, 6, 20));
    const saved = JSON.parse(JSON.stringify(resultFor(progress, 1)));
    expect(resultsForDay(level, saved).total).toBe(resultFor(progress, 1)!.total);
  });

  it('shows timed-out Prompts as unanswered', () => {
    const level = makeLevel(1);
    // No Answer Bank has an entry 12, so every Prompt times out.
    const progress = recordCompletion(emptyProgress(), 1, playThrough(level, 12), new Date(2026, 11, 6, 20));
    const results = resultsForDay(level, resultFor(progress, 1)!);
    expect(results.total).toBe(0);
    expect(results.prompts.every((p) => p.answer === null && p.outcome?.status === 'timed-out')).toBe(true);
  });
});
