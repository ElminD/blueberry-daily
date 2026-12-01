import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLevels } from '../daily/levels';
import {
  PROGRESS_STORAGE_KEY,
  emptyProgress,
  loadProgress,
  markGreetingSeen,
  recordCompletion,
  saveInProgress,
  saveProgress,
  type Progress,
} from '../daily/progress';
import { FakeStorage, playPartway, playThrough } from '../daily/test-helpers';
import { makeLevel } from '../levels/test-level';
import { DailyApp } from './DailyApp';

const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);

/** The most common answer to each sample Prompt: 1 point each. */
const COMMON = ['Labrador', 'Chanel', 'Beverly Hills', 'Jeopardy!', 'Fearless', 'Grumpy Cat', 'Tuna'];
/** A Legendary answer to each sample Prompt. */
const LEGENDARY = ['Otterhound', 'Schiaparelli', 'Cheshire', 'Concentration', 'The Life of a Showgirl', 'Ceiling Cat', 'Olives'];

let storage: FakeStorage;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
  storage = new FakeStorage();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function at(year: number, month: number, day: number, hours = 9, minutes = 0, seconds = 0) {
  vi.setSystemTime(new Date(year, month - 1, day, hours, minutes, seconds));
}

function seed(progress: Progress) {
  saveProgress(storage, progress);
}

function saved(): Progress {
  return loadProgress(storage);
}

function open() {
  return render(<DailyApp levels={levels} storage={storage} />);
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** The big total at the top of a results screen, e.g. "7 of 35". */
function scoreShown() {
  return document.querySelector('.results-total')?.textContent;
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** Answers every remaining Prompt through the screen and leaves the last outcome. */
function playRemaining(answers: string[]) {
  for (const answer of answers) {
    const field = screen.getByRole('textbox', { name: 'Your answer' });
    fireEvent.change(field, { target: { value: answer } });
    fireEvent.submit((field as HTMLInputElement).form!);
    const next = screen.queryByRole('button', { name: 'Next' });
    if (next) fireEvent.click(next);
    else click('See results');
  }
}

const seen = markGreetingSeen(emptyProgress());
function completed(progress: Progress, day: number, entryIndex = 0): Progress {
  return recordCompletion(progress, day, playThrough(makeLevel(day), entryIndex), new Date(2026, 11, 5 + day, 20));
}

describe('before the Birthday', () => {
  it('shows only the countdown', () => {
    at(2026, 11, 30, 9, 30, 15);
    open();
    expect(screen.getByRole('heading', { name: 'Blueberry Daily' })).toBeTruthy();
    expect(screen.getByText('Something is coming on December 6')).toBeTruthy();
    const timeLeft = screen.getByRole('list', { name: 'Time left' }).textContent;
    expect(timeLeft).toBe('5Days14Hours29Minutes45Seconds');
    expect(screen.getByRole('img', { name: 'Blueberry, waiting' })).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('ticks every second and rolls over into the Birthday Greeting at midnight', () => {
    at(2026, 12, 5, 23, 59, 50);
    open();
    expect(screen.getByRole('list', { name: 'Time left' }).textContent).toBe('0Days00Hours00Minutes10Seconds');
    advance(3000);
    expect(screen.getByRole('list', { name: 'Time left' }).textContent).toBe('0Days00Hours00Minutes07Seconds');
    advance(8000);
    expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
  });
});

describe('the Birthday Greeting', () => {
  it('shows once, leads into play, and never shows again', () => {
    at(2026, 12, 6);
    const first = open();
    expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Blueberry in his tie, looking happy' })).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
    click("Let's play");
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
    // The fruit scatter steps aside while she answers.
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);
    expect(saved().greetingSeen).toBe(true);
    first.unmount();

    open();
    expect(screen.queryByRole('heading', { name: 'Happy Birthday!' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
  });

  it('is skipped once seen, even on a later first visit of the day', () => {
    at(2026, 12, 8);
    seed(seen);
    open();
    expect(screen.queryByRole('heading', { name: 'Happy Birthday!' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Day 3' })).toBeTruthy();
  });
});

describe("today's Daily Level", () => {
  it('starts from a start screen, plays, shows results and saves them', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
    expect(screen.getByText('Sunday, December 6')).toBeTruthy();
    // Nothing is running yet: no Prompt on screen and nothing saved.
    expect(screen.queryByText('Prompt 1 of 7')).toBeNull();
    expect(saved().inProgress).toBeNull();

    click('Play');
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
    playRemaining(COMMON);

    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    const result = saved().results['1'];
    expect(result?.total).toBe(7);
    expect(result?.outcomes).toHaveLength(7);
    expect(saved().inProgress).toBeNull();
  });

  it('shows the saved results again when reopened the same day', () => {
    at(2026, 12, 6, 21);
    seed(completed(seen, 1));
    open();
    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(scoreShown()).toBe('7 of 35');
    expect(screen.queryByRole('button', { name: 'Play' })).toBeNull();
  });

  it('saves a part-played Level and resumes it with the time it had left', () => {
    at(2026, 12, 6);
    seed(saveInProgress(seen, 1, playPartway(makeLevel(1))));
    open();
    click('Continue');
    expect(screen.getByText('Prompt 2 of 7')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Time left' }).getAttribute('aria-valuetext')).toBe('25 seconds left');

    // Answer one more Prompt, then "close" the app.
    playRemaining(COMMON.slice(1, 2));
    expect(saved().inProgress?.state.promptIndex).toBe(2);
    expect(saved().inProgress?.state.outcomes).toHaveLength(2);
  });

  it('shows the streak on the start screen from two days on', () => {
    at(2026, 12, 8);
    seed(completed(completed(seen, 1), 2));
    open();
    expect(screen.getByText('2-day streak')).toBeTruthy();
  });
});

describe('a new day', () => {
  it('unlocks the next Daily Level on reopening', () => {
    at(2026, 12, 7);
    seed(completed(seen, 1));
    open();
    expect(screen.getByRole('heading', { name: 'Day 2' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('arrives at midnight while the app stays open', () => {
    at(2026, 12, 6, 23, 59, 58);
    seed(completed(seen, 1));
    open();
    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    advance(3000);
    expect(screen.getByRole('heading', { name: 'Day 2' })).toBeTruthy();
  });

  it('is noticed when the page becomes visible again', () => {
    at(2026, 12, 6, 22);
    seed(completed(seen, 1));
    open();
    // The phone slept: the clock moved on but no timer fired.
    at(2026, 12, 7, 8);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByRole('heading', { name: 'Day 2' })).toBeTruthy();
  });

  it('shows the Napping Screen when no Level exists for today', () => {
    at(2026, 12, 10);
    seed(seen);
    open();
    expect(screen.getByRole('heading', { name: 'Blueberry is napping' })).toBeTruthy();
    expect(screen.getByText('A new Daily Level is coming soon.')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Blueberry, asleep' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Earlier days' })).toBeTruthy();
  });
});

describe('earlier days', () => {
  it('lists earlier Daily Levels with her score or Not played', () => {
    at(2026, 12, 8);
    seed(completed(seen, 1));
    open();
    click('Earlier days');
    const days = screen.getAllByRole('listitem').map((item) => item.textContent);
    expect(days).toEqual(['Day 2Monday, December 7Not played', 'Day 1Sunday, December 67 of 35']);
    expect(screen.getByText("Replays don't change your score")).toBeTruthy();
    click('Back');
    expect(screen.getByRole('heading', { name: 'Day 3' })).toBeTruthy();
  });

  it('a replay shows its results but does not change the saved score', () => {
    at(2026, 12, 7);
    seed(completed(seen, 1));
    open();
    click('Earlier days');
    click(/Day 1/);
    expect(scoreShown()).toBe('7 of 35');
    click('Play again');
    playRemaining(LEGENDARY);

    expect(scoreShown()).toBe('35 of 35');
    expect(screen.getByText("Replays don't change your score. Your score for Day 1 stays 7 of 35.")).toBeTruthy();
    expect(saved().results['1']?.total).toBe(7);
    // Today's Level is untouched by the replay.
    expect(saved().results['2']).toBeUndefined();
    click('Back');
    expect(screen.getAllByRole('listitem')[0]!.textContent).toContain('7 of 35');
  });

  it('plays an unplayed earlier day straight away and keeps that first score', () => {
    at(2026, 12, 8);
    seed(seen);
    open();
    click('Earlier days');
    click(/Day 2/);
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
    playRemaining(LEGENDARY);
    expect(screen.getByText('Saved as your score for Day 2.')).toBeTruthy();
    expect(saved().results['2']?.total).toBe(35);
  });
});

describe('without storage', () => {
  it('still plays through for the session', () => {
    at(2026, 12, 6);
    render(<DailyApp levels={levels} storage={null} />);
    click("Let's play");
    playRemaining(COMMON);
    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
  });

  it('copes with localStorage throwing', () => {
    at(2026, 12, 6);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    render(<DailyApp levels={levels} />);
    click("Let's play");
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  });

  it('copes with writes failing', () => {
    at(2026, 12, 6);
    seed(seen);
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    open();
    click('Play');
    playRemaining(COMMON);
    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(storage.data.get(PROGRESS_STORAGE_KEY)).toBeDefined();
  });
});
