import { describe, expect, it } from 'vitest';
import { makeLevel } from '../levels/test-level';
import { markGreetingSeen, emptyProgress, recordCompletion, saveInProgress, type Progress } from './progress';
import { currentStreak, resolveToday } from './today';
import { loadLevels } from './levels';
import { playPartway, playThrough } from './test-helpers';

const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);
const seen = markGreetingSeen(emptyProgress());
const doneAt = new Date(2026, 11, 6, 20);

function complete(progress: Progress, day: number): Progress {
  return recordCompletion(progress, day, playThrough(makeLevel(day)), doneAt);
}

describe('resolveToday: before the Birthday', () => {
  it('shows the countdown the minute before local midnight on the Birthday', () => {
    const today = resolveToday({ now: new Date(2026, 11, 5, 23, 59, 0), levels, progress: emptyProgress() });
    expect(today).toEqual({ kind: 'countdown', countdown: { days: 0, hours: 0, minutes: 1, seconds: 0 } });
  });

  it('shows the countdown even with Levels bundled and the greeting flag set', () => {
    expect(resolveToday({ now: new Date(2026, 10, 30, 9), levels, progress: seen }).kind).toBe('countdown');
  });
});

describe('resolveToday: the Birthday Greeting', () => {
  it('is due at local midnight on the Birthday, with what follows it', () => {
    const today = resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, progress: emptyProgress() });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.day).toBe(1);
    expect(today.then.kind).toBe('play');
    expect(today.replayable).toEqual([]);
  });

  it('is due on a later day too if she has not opened the app yet', () => {
    const today = resolveToday({ now: new Date(2026, 11, 8, 10), levels, progress: emptyProgress() });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.day).toBe(3);
    expect(today.replayable.map((r) => r.day)).toEqual([1, 2]);
  });

  it('is followed by the Napping Screen if there is no Level for today', () => {
    const today = resolveToday({ now: new Date(2026, 11, 6, 9), levels: loadLevels([]), progress: emptyProgress() });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.then.kind).toBe('napping');
  });

  it('is followed by the done state if today is already completed', () => {
    const progress = complete(emptyProgress(), 1);
    const today = resolveToday({ now: new Date(2026, 11, 6, 22), levels, progress });
    if (today.kind !== 'greeting') throw new Error(`expected greeting, got ${today.kind}`);
    expect(today.then.kind).toBe('done');
  });

  it('is not shown again once seen', () => {
    expect(resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, progress: seen }).kind).toBe('play');
  });
});

describe('resolveToday: play', () => {
  it('offers today\'s Daily Level on day 1', () => {
    const today = resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels, progress: seen });
    expect(today).toMatchObject({ kind: 'play', day: 1, resume: null, replayable: [] });
    if (today.kind === 'play') expect(today.level).toBe(levels.get(1));
  });

  it('offers day 2\'s Level at local midnight on December 7, with day 1 replayable', () => {
    const progress = complete(seen, 1);
    const before = resolveToday({ now: new Date(2026, 11, 6, 23, 59, 59), levels, progress });
    const after = resolveToday({ now: new Date(2026, 11, 7, 0, 0, 0), levels, progress });
    expect(before.kind).toBe('done');
    if (after.kind !== 'play') throw new Error(`expected play, got ${after.kind}`);
    expect(after.day).toBe(2);
    expect(after.level.day).toBe(2);
    expect(after.replayable.map((r) => [r.day, r.result?.total !== undefined])).toEqual([[1, true]]);
  });

  it('includes resumable in-progress state for today', () => {
    const partway = playPartway(makeLevel(2));
    const progress = saveInProgress(seen, 2, partway);
    const today = resolveToday({ now: new Date(2026, 11, 7, 12), levels, progress });
    if (today.kind !== 'play') throw new Error(`expected play, got ${today.kind}`);
    expect(today.resume).toEqual(partway);
  });

  it('does not offer in-progress state that belongs to another day', () => {
    const progress = saveInProgress(seen, 1, playPartway(makeLevel(1)));
    const today = resolveToday({ now: new Date(2026, 11, 7, 12), levels, progress });
    if (today.kind !== 'play') throw new Error(`expected play, got ${today.kind}`);
    expect(today.resume).toBeNull();
  });
});

describe('resolveToday: done', () => {
  it('carries the saved result for today', () => {
    const progress = complete(seen, 1);
    const today = resolveToday({ now: new Date(2026, 11, 6, 21), levels, progress });
    if (today.kind !== 'done') throw new Error(`expected done, got ${today.kind}`);
    expect(today.result).toBe(progress.results['1']);
    expect(today.level.day).toBe(1);
  });
});

describe('resolveToday: napping', () => {
  it('shows the Napping Screen when there is no Level for today, with earlier Levels still replayable', () => {
    const progress = complete(seen, 2);
    const today = resolveToday({ now: new Date(2026, 11, 9, 8), levels, progress });
    if (today.kind !== 'napping') throw new Error(`expected napping, got ${today.kind}`);
    expect(today.day).toBe(4);
    expect(today.replayable.map((r) => r.day)).toEqual([1, 2, 3]);
    expect(today.replayable.map((r) => r.result !== null)).toEqual([false, true, false]);
  });

  it('shows the Napping Screen on the Birthday if no Levels exist at all', () => {
    const today = resolveToday({ now: new Date(2026, 11, 6, 0, 0, 0), levels: loadLevels([]), progress: seen });
    expect(today).toEqual({ kind: 'napping', day: 1, replayable: [] });
  });

  it('lists only Levels that exist, skipping gaps, and never future ones', () => {
    const sparse = loadLevels([makeLevel(1), makeLevel(3), makeLevel(9)]);
    const today = resolveToday({ now: new Date(2026, 11, 8, 8), levels: sparse, progress: seen });
    expect(today.kind).toBe('play');
    if (today.kind === 'play') expect(today.replayable.map((r) => r.day)).toEqual([1]);
  });

  it('works long after the Birthday across a year end', () => {
    const today = resolveToday({ now: new Date(2027, 2, 14, 12), levels, progress: seen });
    expect(today).toMatchObject({ kind: 'napping', day: 99 });
  });
});

describe('currentStreak', () => {
  it('is 0 with nothing completed', () => {
    expect(currentStreak(emptyProgress(), 5)).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    let progress = emptyProgress();
    for (const day of [1, 2, 3]) progress = complete(progress, day);
    expect(currentStreak(progress, 3)).toBe(3);
  });

  it('still counts a streak ending yesterday while today is not done', () => {
    let progress = emptyProgress();
    for (const day of [1, 2]) progress = complete(progress, day);
    expect(currentStreak(progress, 3)).toBe(2);
  });

  it('is 0 when the last completed day was before yesterday', () => {
    const progress = complete(complete(emptyProgress(), 1), 2);
    expect(currentStreak(progress, 4)).toBe(0);
  });

  it('stops at a gap', () => {
    let progress = emptyProgress();
    for (const day of [1, 3, 4, 5]) progress = complete(progress, day);
    expect(currentStreak(progress, 5)).toBe(3);
  });

  it('ignores later days when counting back from an earlier today', () => {
    let progress = emptyProgress();
    for (const day of [1, 2, 4]) progress = complete(progress, day);
    expect(currentStreak(progress, 2)).toBe(2);
  });
});
