import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App, { RESET_CONFIRM, RESET_REHEARSAL_CONFIRM } from './App';
import { REHEARSAL_KEY_SUFFIX } from './app/storage';
import { PROGRESS_STORAGE_KEY, emptyProgress, markGreetingSeen } from './daily/progress';

const REAL_KEY = PROGRESS_STORAGE_KEY;
const REHEARSAL_KEY = PROGRESS_STORAGE_KEY + REHEARSAL_KEY_SUFFIX;

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
});

test('the default route is the daily app: a countdown before the Birthday', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'], now: new Date(2026, 10, 30, 12) });
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Blueberry Daily' })).toBeTruthy();
  expect(screen.getByText('Something is coming on December 6')).toBeTruthy();
});

test('?date moves "now" to a local time and the clock runs on from there', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'], now: new Date(2026, 0, 1) });
  window.history.replaceState({}, '', '/?date=2026-12-05T23:59:58');
  render(<App />);
  expect(screen.getByText('Something is coming on December 6')).toBeTruthy();
  act(() => {
    vi.advanceTimersByTime(3000);
  });
  expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
});

test('?sample uses generated Levels and keeps rehearsal progress apart from the real record', () => {
  window.history.replaceState({}, '', '/?sample=3&date=2026-12-08T09:00');
  window.localStorage.setItem(REAL_KEY, JSON.stringify(markGreetingSeen(emptyProgress())));
  render(<App />);
  // The real record has seen the greeting, but the rehearsal has not.
  expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
  act(() => screen.getByRole('button', { name: "Let's play" }).click());
  // Sudoku keeps its real Levels, up to the sample's last day.
  expect(screen.getByRole('button', { name: 'Play: Sudoku' })).toBeTruthy();
  act(() => screen.getByRole('button', { name: 'Play: Rare Answers' }).click());
  expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  expect(JSON.parse(window.localStorage.getItem(REHEARSAL_KEY)!).rareAnswers.inProgress.day).toBe(3);
  expect(JSON.parse(window.localStorage.getItem(REAL_KEY)!).rareAnswers.inProgress).toBeNull();
});

test('?sample past the last sample day shows the Napping Screen', () => {
  window.history.replaceState({}, '', '/?sample=3&date=2026-12-09T09:00');
  window.localStorage.setItem(REHEARSAL_KEY, JSON.stringify(markGreetingSeen(emptyProgress())));
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Blueberry is napping' })).toBeTruthy();
});

test('?reset clears saved progress after a confirm and drops itself from the address', () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'], now: new Date(2026, 11, 6, 9) });
  window.localStorage.setItem(REAL_KEY, JSON.stringify(markGreetingSeen(emptyProgress())));
  window.history.replaceState({}, '', '/?reset');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(<App />);
  expect(confirm).toHaveBeenCalledWith(RESET_CONFIRM);
  expect(JSON.parse(window.localStorage.getItem(REAL_KEY)!).greetingSeen).toBe(false);
  expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
  expect(window.location.search).toBe('');
});

test("?reset clears the per-day saves of the Games that keep their own, only in the mode it applies to", () => {
  const real = ['blueberry-daily:word:day-1', 'blueberry-daily:map:in-progress:day-1', 'blueberry-daily:show:in-progress:day-1'];
  const preview = ['blueberry-daily:word-preview:day-1', 'blueberry-daily:map:in-progress:preview', 'blueberry-daily:show:in-progress'];
  for (const key of [...real, ...real.map((k) => k + REHEARSAL_KEY_SUFFIX), ...preview]) window.localStorage.setItem(key, 'saved');
  window.history.replaceState({}, '', '/?reset&date=2026-12-06T09:00');
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  render(<App />);
  for (const key of real) {
    expect(window.localStorage.getItem(key + REHEARSAL_KEY_SUFFIX)).toBeNull();
    expect(window.localStorage.getItem(key)).toBe('saved');
  }
  cleanup();
  window.history.replaceState({}, '', '/?reset');
  render(<App />);
  for (const key of real) expect(window.localStorage.getItem(key)).toBeNull();
  for (const key of preview) expect(window.localStorage.getItem(key)).toBe('saved');
});

test('?reset keeps progress when the confirm is declined', () => {
  window.localStorage.setItem(REHEARSAL_KEY, JSON.stringify(markGreetingSeen(emptyProgress())));
  window.history.replaceState({}, '', '/?reset&date=2026-12-06T09:00');
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  render(<App />);
  expect(confirm).toHaveBeenCalledWith(RESET_REHEARSAL_CONFIRM);
  expect(JSON.parse(window.localStorage.getItem(REHEARSAL_KEY)!).greetingSeen).toBe(true);
  expect(window.location.search).toBe('?date=2026-12-06T09%3A00');
});

test('renders the play screen with the sample Level when the URL has ?play', () => {
  window.history.replaceState({}, '', '/?play');
  render(<App />);
  expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  expect(screen.getByText('A dog breed')).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Blueberry Daily' })).toBeNull();
});

test('renders the kit preview when the URL has ?kit', () => {
  window.history.replaceState({}, '', '/?kit');
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Pixel kit' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Blueberry Daily' })).toBeNull();
  expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
});
