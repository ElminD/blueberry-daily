import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLevels } from '../daily/levels';
import {
  LEGACY_PROGRESS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  emptyProgress,
  loadProgress,
  markGreetingSeen,
  recordCompletion,
  recordSudokuCompletion,
  saveInProgress,
  saveProgress,
  type Progress,
} from '../daily/progress';
import { FakeStorage, playPartway, playThrough } from '../daily/test-helpers';
import { makeLevel } from '../levels/test-level';
import { DIFFICULTY_NAMES } from '../sudoku/difficulty';
import { generateLevel } from '../sudoku/generate';
import { loadSudokuLevels } from '../sudoku/levels';
import { SAVE_TIME_EVERY_MS, reduceSudoku, startSudoku } from '../sudoku/play';
import type { SudokuLevel } from '../sudoku/types';
import { DailyApp } from './DailyApp';

const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);
const sudokuLevels = loadSudokuLevels([generateLevel(1), generateLevel(2), generateLevel(3)]);

/** The most common answer to each sample Prompt: 1 point each. */
const COMMON = ['Labrador', 'Chanel', 'Beverly Hills', 'Jeopardy!', 'Fearless', 'Grumpy Cat', 'Tuna'];
/** A Legendary answer to each sample Prompt. */
const LEGENDARY = ['Otterhound', 'Schiaparelli', 'Cheshire', 'Concentration', 'The Life of a Showgirl', 'Ceiling Cat', 'Olives'];

let storage: FakeStorage;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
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

const none = () => false;

function open(sudoku: ReadonlyMap<number, SudokuLevel> = sudokuLevels) {
  return render(<DailyApp levels={levels} sudokuLevels={sudoku} storage={storage} />);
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

/** The badge on a Game's card on the home screen. */
function cardBadge(game: string) {
  const card = screen.getByRole('heading', { name: game }).closest('section')!;
  return card.querySelector('.bb-badge')?.textContent ?? null;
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

// --- Sudoku through the screen ---

function cells() {
  return [...document.querySelectorAll<HTMLButtonElement>('.sudoku-cell')];
}

function enter(cell: number, digit: number) {
  fireEvent.click(cells()[cell]!);
  fireEvent.click(within(screen.getByRole('group', { name: 'Digits' })).getByRole('button', { name: new RegExp(`^${digit}(, all placed)?$`) }));
}

function emptyCellsOf(level: SudokuLevel) {
  return [...level.givens].flatMap((ch, cell) => (ch === '0' ? [cell] : []));
}

/** Fills every empty cell with its answer, through the screen. */
function solveOnScreen(level: SudokuLevel, from = 0) {
  for (const cell of emptyCellsOf(level).slice(from)) enter(cell, Number(level.solution[cell]));
}

function solvedSudoku(progress: Progress, day: number, elapsedMs: number): Progress {
  const level = generateLevel(day);
  let state = reduceSudoku(startSudoku(level), { type: 'tick', elapsedMs });
  for (const cell of emptyCellsOf(level)) {
    state = reduceSudoku(state, { type: 'select', cell });
    state = reduceSudoku(state, { type: 'digit', digit: Number(level.solution[cell]) });
  }
  return recordSudokuCompletion(progress, day, state, new Date(2026, 11, 5 + day, 20));
}

/** Presses Share on a results screen and returns what it copied. */
async function shareText() {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
  });
  expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy();
  return writeText.mock.calls[0]![0] as string;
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
    // Blueberry and Lemon wait with it: tap a cat for an outfit, Blueberry's arrows change his face.
    expect(screen.getByRole('img', { name: 'Blueberry sitting, awe' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Lemon sitting, calm' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Coconut sitting/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Fig sitting/ })).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      "Blueberry's previous face",
      "Change Blueberry's outfit",
      "Blueberry's next face",
      "Change Lemon's outfit",
      "Change Coconut's look",
      'A butterfly. Tap it and Fig hunts',
      "Change Fig's outfit",
    ]);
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
  it('shows once, leads to both Games, and never shows again', () => {
    at(2026, 12, 6);
    const first = open();
    expect(screen.getByRole('heading', { name: 'Happy Birthday!' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Blueberry in his tie, looking happy' })).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
    click("Let's play");
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
    expect(saved().greetingSeen).toBe(true);
    click('Play: Rare Answers');
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
    // The fruit scatter steps aside while she answers.
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);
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

describe('the home screen', () => {
  it('shows both Games, not started, with what each one is', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
    expect(screen.getByText('Sunday, December 6')).toBeTruthy();
    expect(cardBadge('Rare Answers')).toBe('Not started');
    expect(cardBadge('Sudoku')).toBe('Not started');
    expect(screen.getByText('7 Prompts, 30 seconds each')).toBeTruthy();
    // The Birthday is easy.
    expect(screen.getByText('Easy 9x9 Sudoku')).toBeTruthy();
    // Nothing is running yet and nothing is saved.
    expect(saved().rareAnswers.inProgress).toBeNull();
    expect(saved().sudoku.inProgress).toEqual({});
  });

  it('shows in progress and done for each Game, with score and time', () => {
    at(2026, 12, 6, 21);
    seed(solvedSudoku(saveInProgress(seen, 1, playPartway(makeLevel(1))), 1, 754_000));
    open();
    expect(cardBadge('Rare Answers')).toBe('In progress');
    expect(screen.getByRole('button', { name: 'Continue: Rare Answers' })).toBeTruthy();
    expect(cardBadge('Sudoku')).toBe('Solved in 12:34');
    click('See results: Sudoku');
    expect(screen.getByRole('heading', { name: 'Sudoku solved' })).toBeTruthy();
    expect(screen.getByText('12:34')).toBeTruthy();
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    click('Back');
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
  });

  it('shows a napping card for a Game without a Level today, and keeps the other one', () => {
    at(2026, 12, 7);
    seed(seen);
    open(loadSudokuLevels([generateLevel(1)]));
    expect(screen.getByText('Blueberry is napping. A new one is coming soon.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Sudoku/ })).toBeNull();
    expect(cardBadge('Rare Answers')).toBe('Not started');
  });

  it('shows the streak from two days on, counting days with either Game done', () => {
    at(2026, 12, 8);
    seed(solvedSudoku(completed(seen, 1), 2, 60_000));
    open();
    expect(screen.getByText('2-day streak')).toBeTruthy();
  });

  it('carries over Rare Answers progress saved before Sudoku existed', () => {
    at(2026, 12, 7);
    const old = completed(seen, 1);
    storage.setItem(
      LEGACY_PROGRESS_STORAGE_KEY,
      JSON.stringify({ version: 1, greetingSeen: true, results: old.rareAnswers.results, inProgress: null }),
    );
    open();
    expect(screen.queryByRole('heading', { name: 'Happy Birthday!' })).toBeNull();
    click('Earlier days');
    expect(screen.getAllByRole('listitem')[0]!.textContent).toContain('7 of 35');
  });
});

describe("today's Rare Answers", () => {
  it('plays, shows results and saves them', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Rare Answers');
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
    playRemaining(COMMON);

    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    const result = saved().rareAnswers.results['1'];
    expect(result?.total).toBe(7);
    expect(result?.outcomes).toHaveLength(7);
    expect(saved().rareAnswers.inProgress).toBeNull();
    click('Back');
    expect(cardBadge('Rare Answers')).toBe('7 of 35');
  });

  it('shows the saved results again when reopened the same day, with Share', async () => {
    at(2026, 12, 6, 21);
    seed(completed(seen, 1));
    open();
    click('See results: Rare Answers');
    expect(scoreShown()).toBe('7 of 35');
    expect(screen.queryByRole('button', { name: 'Play again' })).toBeNull();
    expect(await shareText()).toBe(
      ['🫐 Blueberry Daily, Day 1 · Rare Answers', 'Dove 7/35 crackers deep 🧀', '🟦🟦🟦🟦🟦🟦🟦', 'https://blueberry-daily-production.up.railway.app/'].join('\n'),
    );
  });

  it('saves a part-played Level and resumes it with the time it had left', () => {
    at(2026, 12, 6);
    seed(saveInProgress(seen, 1, playPartway(makeLevel(1))));
    open();
    click('Continue: Rare Answers');
    expect(screen.getByText('Prompt 2 of 7')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Time left' }).getAttribute('aria-valuetext')).toBe('25 seconds left');

    // Answer one more Prompt, then "close" the app.
    playRemaining(COMMON.slice(1, 2));
    expect(saved().rareAnswers.inProgress?.state.promptIndex).toBe(2);
    expect(saved().rareAnswers.inProgress?.state.outcomes).toHaveLength(2);
  });

  it('leaves with Back mid-Level, keeps her place, and resumes from the home screen', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Rare Answers');
    playRemaining(COMMON.slice(0, 1));
    click('Back');

    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
    expect(cardBadge('Rare Answers')).toBe('In progress');
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
    click('Continue: Rare Answers');
    expect(screen.getByText('Prompt 2 of 7')).toBeTruthy();
  });
});

describe("today's Sudoku", () => {
  const level = generateLevel(1);
  const empties = emptyCellsOf(level);

  it('plays to the end: calm page, Blueberry watching, then the time and a Score Reaction', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Sudoku');
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);
    expect(screen.getByRole('img', { name: 'Blueberry, watching' })).toBeTruthy();
    expect(cells()).toHaveLength(81);
    // No clock on screen.
    expect(screen.queryByText(/\d+:\d\d/)).toBeNull();

    advance(4 * 60_000);
    solveOnScreen(level);

    expect(screen.getByRole('heading', { name: 'Sudoku solved' })).toBeTruthy();
    expect(screen.getByText('4:00')).toBeTruthy();
    expect(screen.getByRole('img', { name: "Blueberry's Score Reaction: great" })).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
    expect(saved().sudoku.results['1']).toMatchObject({ elapsedMs: 240_000, difficulty: 'easy' });
    expect(saved().sudoku.inProgress).toEqual({});
    click('Back');
    expect(cardBadge('Sudoku')).toBe('Solved in 4:00');
  });

  it('locks Givens, shows conflicts, and marks a digit when all nine are placed', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Sudoku');
    const given = [...level.givens].findIndex((ch) => ch !== '0');
    enter(given, (Number(level.givens[given]) % 9) + 1);
    expect(cells()[given]!.textContent).toBe(level.givens[given]);
    expect(cells()[given]!.className).toContain('sudoku-cell--given');

    // Repeat a Given's digit in its own row: both are marked as clashing.
    const row = Math.floor(empties[0]! / 9);
    const rowGiven = [...level.givens].findIndex((ch, cell) => ch !== '0' && Math.floor(cell / 9) === row);
    enter(empties[0]!, Number(level.givens[rowGiven]));
    expect(cells()[empties[0]!]!.className).toContain('sudoku-cell--conflict');
    expect(cells()[rowGiven]!.className).toContain('sudoku-cell--conflict');
    click('Undo');
    expect(cells()[empties[0]!]!.className).not.toContain('sudoku-cell--conflict');

    // Selecting a cell highlights its row, column and box, and the same digit elsewhere.
    fireEvent.click(cells()[given]!);
    expect(document.querySelectorAll('.sudoku-cell--related')).toHaveLength(20);
    expect(document.querySelectorAll('.sudoku-cell--same').length).toBeGreaterThan(0);

    // Fill in every 5: the pad shows 5 as all placed.
    for (const cell of empties) if (level.solution[cell] === '5') enter(cell, 5);
    expect(screen.getByRole('button', { name: '5, all placed' })).toBeTruthy();
  });

  it('resets to the starting grid, and Undo brings it all back', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Sudoku');
    const reset = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Reset' });
    expect(reset().disabled).toBe(true);
    enter(empties[0]!, 2);
    enter(empties[1]!, 7);
    click('Reset');
    expect([empties[0]!, empties[1]!].map((cell) => cells()[cell]!.textContent)).toEqual(['', '']);
    expect(reset().disabled).toBe(true);
    click('Undo');
    expect([empties[0]!, empties[1]!].map((cell) => cells()[cell]!.textContent)).toEqual(['2', '7']);
  });

  it('takes Notes, erases them, and undoes', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Sudoku');
    click('Notes off');
    expect(screen.getByRole('button', { name: 'Notes on' }).getAttribute('aria-pressed')).toBe('true');
    enter(empties[0]!, 2);
    enter(empties[0]!, 7);
    expect(cells()[empties[0]!]!.getAttribute('aria-label')).toMatch(/empty, notes 2 7$/);
    click('Erase');
    expect(cells()[empties[0]!]!.getAttribute('aria-label')).toMatch(/: empty$/);
    click('Undo');
    expect(cells()[empties[0]!]!.getAttribute('aria-label')).toMatch(/notes 2 7$/);
  });

  it('saves every move, resumes after the app is closed, and saves time only now and then', () => {
    at(2026, 12, 6);
    seed(seen);
    const first = open();
    click('Play: Sudoku');
    const writes = vi.spyOn(storage, 'setItem');
    enter(empties[0]!, Number(level.solution[empties[0]!]));
    expect(writes).toHaveBeenCalledTimes(1);
    expect(saved().sudoku.inProgress['1']?.values[empties[0]!]).toBe(Number(level.solution[empties[0]!]));

    // Time alone: no write for each tick, one after SAVE_TIME_EVERY_MS.
    advance(SAVE_TIME_EVERY_MS - 2000);
    expect(writes).toHaveBeenCalledTimes(1);
    advance(2000);
    expect(writes).toHaveBeenCalledTimes(2);
    expect(saved().sudoku.inProgress['1']?.elapsedMs).toBeGreaterThanOrEqual(SAVE_TIME_EVERY_MS);
    first.unmount();

    open();
    expect(cardBadge('Sudoku')).toBe('In progress');
    click('Continue: Sudoku');
    expect(cells()[empties[0]!]!.textContent).toBe(level.solution[empties[0]!]);
    solveOnScreen(level, 1);
    expect(screen.getByRole('heading', { name: 'Sudoku solved' })).toBeTruthy();
    expect(saved().sudoku.results['1']!.elapsedMs).toBeGreaterThanOrEqual(SAVE_TIME_EVERY_MS);
  });

  it('saves when she leaves with Back and when the page hides', () => {
    at(2026, 12, 6);
    seed(seen);
    open();
    click('Play: Sudoku');
    // Opening and leaving at once saves nothing.
    click('Back');
    expect(saved().sudoku.inProgress).toEqual({});
    expect(cardBadge('Sudoku')).toBe('Not started');

    click('Play: Sudoku');
    advance(5000);
    click('Back');
    expect(saved().sudoku.inProgress['1']?.elapsedMs).toBe(5000);
    expect(cardBadge('Sudoku')).toBe('In progress');

    click('Continue: Sudoku');
    advance(3000);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(saved().sudoku.inProgress['1']?.elapsedMs).toBe(8000);
    // Time in the background does not count.
    advance(60_000);
    expect(saved().sudoku.inProgress['1']?.elapsedMs).toBe(8000);
  });
});

describe('a new day', () => {
  it('unlocks the next Daily Levels on reopening', () => {
    at(2026, 12, 7);
    seed(completed(seen, 1));
    open();
    expect(screen.getByRole('heading', { name: 'Day 2' })).toBeTruthy();
    expect(cardBadge('Rare Answers')).toBe('Not started');
  });

  it('arrives at midnight while the app stays open', () => {
    at(2026, 12, 6, 23, 59, 58);
    seed(completed(seen, 1));
    open();
    expect(screen.getByRole('heading', { name: 'Day 1' })).toBeTruthy();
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

  it('shows the Napping Screen when no Game has a Level for today', () => {
    at(2026, 12, 10);
    seed(seen);
    render(<DailyApp levels={levels} sudokuLevels={sudokuLevels} storage={storage} wordDays={none} mapDays={none} showDays={none} />);
    expect(screen.getByRole('heading', { name: 'Blueberry is napping' })).toBeTruthy();
    expect(screen.getByText('A new Daily Level is coming soon.')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Blueberry, asleep' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Earlier days' })).toBeTruthy();
  });
});

describe('earlier days', () => {
  it('lists earlier Rare Answers Levels with her score or Not played', () => {
    at(2026, 12, 8);
    seed(completed(seen, 1));
    open();
    click('Earlier days');
    const days = within(screen.getByRole('list', { name: 'Earlier Rare Answers days' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(days).toEqual(['Day 2Monday, December 7Not played', 'Day 1Sunday, December 67 of 35']);
    expect(screen.getByText("Replays don't change your score")).toBeTruthy();
    click('Back');
    expect(screen.getByRole('heading', { name: 'Day 3' })).toBeTruthy();
  });

  it('a replay shows its results but does not change the saved score', async () => {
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
    // Shares the replay's own score, under the day it belongs to.
    expect(await shareText()).toMatch(/^🫐 Blueberry Daily, Day 1 · Rare Answers\nDove 35\/35 crackers deep 🧀\n🫐{7}\n/u);
    expect(saved().rareAnswers.results['1']?.total).toBe(7);
    // Today's Level is untouched by the replay.
    expect(saved().rareAnswers.results['2']).toBeUndefined();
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
    expect(saved().rareAnswers.results['2']?.total).toBe(35);
  });

  it('leaves an earlier day with Back, back to the list, saving nothing', () => {
    at(2026, 12, 8);
    seed(seen);
    open();
    click('Earlier days');
    click(/Day 2/);
    playRemaining(LEGENDARY.slice(0, 1));
    click('Back');

    expect(screen.getByRole('list', { name: 'Earlier Rare Answers days' })).toBeTruthy();
    expect(saved().rareAnswers.results['2']).toBeUndefined();
    expect(screen.getAllByRole('listitem')[0]!.textContent).toContain('Not played');
  });

  it('switches to Sudoku, solves an earlier day for the first time, and keeps that time', () => {
    at(2026, 12, 8);
    seed(saveInProgress(seen, 3, playPartway(makeLevel(3))));
    open();
    click('Earlier days');
    click('Sudoku');
    expect(screen.getByRole('button', { name: 'Sudoku' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText("Replays don't change your time")).toBeTruthy();
    click(/Day 2/);
    advance(90_000);
    solveOnScreen(generateLevel(2));
    expect(screen.getByText('Saved as your time for Day 2.')).toBeTruthy();
    expect(saved().sudoku.results['2']?.elapsedMs).toBe(90_000);
    click('Back');
    // Back to the Sudoku list.
    expect(within(screen.getByRole('list', { name: 'Earlier Sudoku days' })).getAllByRole('listitem')[0]!.textContent).toContain(
      'Solved in 1:30',
    );
  });

  it('a Sudoku replay shows its own time but keeps the saved one', async () => {
    at(2026, 12, 7);
    seed(solvedSudoku(seen, 1, 600_000));
    open();
    click('Earlier days');
    // Only Sudoku has a played earlier day, but both Games have earlier days, so the tabs show.
    click('Sudoku');
    click(/Day 1/);
    expect(screen.getByText('10:00')).toBeTruthy();
    const difficulty = DIFFICULTY_NAMES[generateLevel(1).difficulty];
    expect(await shareText()).toBe(
      ['🫐 Blueberry Daily, Day 1 · Sudoku', `🧩 ${difficulty}, solved in 10:00`, 'https://blueberry-daily-production.up.railway.app/'].join('\n'),
    );
    click('Play again');
    advance(65_000);
    solveOnScreen(generateLevel(1));
    expect(screen.getByText('1:05')).toBeTruthy();
    expect(screen.getByText("Replays don't change your time. Your time for Day 1 stays 10:00.")).toBeTruthy();
    expect(saved().sudoku.results['1']?.elapsedMs).toBe(600_000);
    expect(await shareText()).toContain(`🧩 ${difficulty}, solved in 1:05`);
  });

  it('a Sudoku left part-way on an earlier day shows In progress and resumes', () => {
    at(2026, 12, 8);
    seed(seen);
    open();
    click('Earlier days');
    click('Sudoku');
    click(/Day 1/);
    const level = generateLevel(1);
    const cell = emptyCellsOf(level)[0]!;
    enter(cell, Number(level.solution[cell]));
    click('Back');
    expect(within(screen.getByRole('list', { name: 'Earlier Sudoku days' })).getAllByRole('listitem')[1]!.textContent).toContain(
      'In progress',
    );
    click(/Day 1/);
    expect(cells()[cell]!.textContent).toBe(level.solution[cell]);
  });
});

describe('without storage', () => {
  it('still plays through for the session', () => {
    at(2026, 12, 6);
    render(<DailyApp levels={levels} sudokuLevels={sudokuLevels} storage={null} />);
    click("Let's play");
    click('Play: Rare Answers');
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
    render(<DailyApp levels={levels} sudokuLevels={sudokuLevels} />);
    click("Let's play");
    click('Play: Rare Answers');
    expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  });

  it('copes with writes failing', () => {
    at(2026, 12, 6);
    seed(seen);
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    open();
    click('Play: Rare Answers');
    playRemaining(COMMON);
    expect(screen.getByRole('heading', { name: 'Level complete' })).toBeTruthy();
    expect(storage.data.get(PROGRESS_STORAGE_KEY)).toBeDefined();
  });
});
