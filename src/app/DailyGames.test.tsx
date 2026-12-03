// The home screen with all five Games: Blueberry's Word, Where's Blueberry? and The
// Blueberry Show load lazily, keep their own per-day saves and record completions in
// the progress record. Real timers, since the Games load with a dynamic import.
import { SHOW_LAST_DAY } from './gameSaves';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLevels } from '../daily/levels';
import { emptyProgress, loadProgress, markGreetingSeen, saveProgress, type StorageLike } from '../daily/progress';
import { FakeStorage } from '../daily/test-helpers';
import { makeLevel } from '../levels/test-level';
import { loadMapLevels } from '../map/levels';
import { serializeMapProgress } from '../map/play';
import { reduceShow, startShow, type ShowEvent } from '../show/play';
import { loadShowLevels } from '../show/levels';
import { serializeShowState } from '../show/storage';
import { generateLevel } from '../sudoku/generate';
import { loadSudokuLevels } from '../sudoku/levels';
import { wordLevelForDay } from '../word/words';
import type { Clock } from './clock';
import { DailyApp } from './DailyApp';
import { mapSaveKey, showSaveKey, wordSaveKey } from './gameSaves';
import { REHEARSAL_KEY_SUFFIX, rehearsalStorage } from './storage';

const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);
const sudokuLevels = loadSudokuLevels([generateLevel(1), generateLevel(2), generateLevel(3)]);
const LOAD = { timeout: 15_000 };

let storage: FakeStorage;

beforeEach(() => {
  storage = new FakeStorage();
  saveProgress(storage, markGreetingSeen(emptyProgress()));
});

afterEach(() => {
  cleanup();
  document.body.className = '';
});

/** A clock fixed at 9:00 on a day of December 2026 (6 is the Birthday, Day 1). */
function december(day: number): Clock {
  return () => new Date(2026, 11, day, 9);
}

function open(day: number, store: StorageLike | null = storage) {
  return render(<DailyApp levels={levels} sudokuLevels={sudokuLevels} storage={store} clock={december(day)} />);
}

function cardOf(game: string) {
  return screen.getByRole('heading', { name: game }).closest('section')! as HTMLElement;
}

function cardBadge(game: string) {
  return cardOf(game).querySelector('.bb-badge')?.textContent ?? null;
}

/**
 * Waits for a Game's play screen (its Back button), then lets React finish the effects from that
 * render. A lazily loaded Game appears outside act, so its effects (the Word keyboard listener is
 * one) can still be pending when the button is found; keys typed then would be dropped.
 */
async function gameReady() {
  const back = await screen.findByRole('button', { name: 'Back' }, LOAD);
  await act(async () => {});
  return back;
}

function typeWord(word: string) {
  for (const key of word) fireEvent.keyDown(window, { key });
  fireEvent.keyDown(window, { key: 'Enter' });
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

/** A five-letter word that is a guess but not the answer. */
function wrongGuess(answer: string) {
  return answer === 'slate' ? 'crane' : 'slate';
}

function finishedShowSave(day: number) {
  const level = loadShowLevels().get(day)!;
  const events: ShowEvent[] = [{ type: 'start' }];
  for (let c = 0; c < 3; c += 1) {
    for (let r = 0; r < 3; r += 1) events.push({ type: 'open', column: c, row: r }, { type: 'double-wager', amount: 100 * (r + 1) }, { type: 'answer', choice: 0 }, { type: 'next' });
  }
  events.push({ type: 'wager', amount: 0 }, { type: 'answer', choice: 0 }, { type: 'next' });
  const state = events.reduce((s, e) => reduceShow(level, s, e), startShow(level));
  expect(state.phase).toBe('finished');
  return serializeShowState(state);
}

/** A map save with every place guessed exactly, waiting on the last reveal. */
function allPlacesGuessed(day: number) {
  const level = loadMapLevels().get(day)!;
  return serializeMapProgress({
    day,
    index: 4,
    phase: 'revealed',
    pin: null,
    results: level.places.map((place) => ({ place, guess: { lon: place.lon, lat: place.lat }, distanceKm: 0, points: 100 })),
  });
}

describe('the home screen with five Games', () => {
  it('shows a card for each Game in order, not started', () => {
    open(6);
    const cards = within(screen.getByRole('list', { name: "Today's Games" })).getAllByRole('heading');
    expect(cards.map((h) => h.textContent)).toEqual([
      'Rare Answers',
      'Sudoku',
      "Blueberry's Word",
      "Where's Blueberry?",
      'The Blueberry Show',
    ]);
    for (const name of ["Blueberry's Word", "Where's Blueberry?", 'The Blueberry Show']) {
      expect(cardBadge(name)).toBe('Not started');
      expect(within(cardOf(name)).getByRole('button', { name: `Play: ${name}` })).toBeTruthy();
    }
  });

  it('naps The Blueberry Show after its last Level and keeps the other cards', () => {
    open(SHOW_LAST_DAY + 7);
    expect(within(cardOf('The Blueberry Show')).getByText('Blueberry is napping. A new one is coming soon.')).toBeTruthy();
    expect(cardBadge("Blueberry's Word")).toBe('Not started');
  });
});

describe("Blueberry's Word from the home screen", () => {
  it('plays on a calm page, keeps a guess through Back, then saves the result', async () => {
    const { answer } = wordLevelForDay(1);
    open(6);
    fireEvent.click(screen.getByRole('button', { name: "Play: Blueberry's Word" }));
    const back = await gameReady();
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);

    typeWord(wrongGuess(answer));
    expect(storage.getItem(wordSaveKey(1))).toContain(wrongGuess(answer));
    fireEvent.click(back);
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
    expect(cardBadge("Blueberry's Word")).toBe('In progress');

    fireEvent.click(screen.getByRole('button', { name: "Continue: Blueberry's Word" }));
    await gameReady();
    typeWord(answer);
    await screen.findByText('You found it!', undefined, { timeout: 5_000 });
    expect(loadProgress(storage).word.results['1']).toMatchObject({ solved: true, guessesUsed: 2, guesses: [wrongGuess(answer), answer] });
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    const shared = await shareText();
    expect(shared).toMatch(/^🫐 Blueberry Daily, Day 1 · Blueberry's Word\n2\/6\n[🟩🟨⬛]{5}\n🟩{5}\nhttps:/u);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(cardBadge("Blueberry's Word")).toBe('Solved in 2');
  }, 30_000);

  it('in a rehearsal saves only under rehearsal keys', async () => {
    const real = new FakeStorage();
    const rehearsal = rehearsalStorage(real)!;
    saveProgress(rehearsal, markGreetingSeen(emptyProgress()));
    open(6, rehearsal);
    fireEvent.click(screen.getByRole('button', { name: "Play: Blueberry's Word" }));
    await gameReady();
    typeWord(wrongGuess(wordLevelForDay(1).answer));
    expect(real.getItem(wordSaveKey(1))).toBeNull();
    expect(real.getItem(wordSaveKey(1) + REHEARSAL_KEY_SUFFIX)).not.toBeNull();
  }, 30_000);
});

describe("Where's Blueberry? from the home screen", () => {
  it('resumes a saved Level for today and records the score', async () => {
    storage.setItem(mapSaveKey(1), allPlacesGuessed(1));
    open(6);
    expect(cardBadge("Where's Blueberry?")).toBe('In progress');
    fireEvent.click(screen.getByRole('button', { name: "Continue: Where's Blueberry?" }));
    fireEvent.click(await screen.findByRole('button', { name: 'See results' }, LOAD));
    await screen.findByRole('heading', { name: 'Level complete' }, LOAD);
    expect(loadProgress(storage).map.results['1']).toMatchObject({ total: 500, max: 500 });
    expect(storage.getItem(mapSaveKey(1))).toBeNull();
    expect(await shareText()).toContain("Day 1 · Where's Blueberry?\n500/500\n🎯🎯🎯🎯🎯\n🎯 100 · 0 km\n");
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(cardBadge("Where's Blueberry?")).toBe('500 of 500');
  }, 30_000);

  it("never touches today's save when an earlier day is played", async () => {
    storage.setItem(mapSaveKey(3), 'today');
    open(8);
    fireEvent.click(screen.getByRole('button', { name: 'Earlier days' }));
    fireEvent.click(screen.getByRole('button', { name: "Where's Blueberry?" }));
    fireEvent.click(screen.getByRole('button', { name: /^Day 1\b/ }));
    await gameReady();
    expect(screen.getByText('Place 1 of 5')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Earlier days' })).toBeTruthy();
    expect(storage.getItem(mapSaveKey(3))).toBe('today');
  }, 30_000);
});

describe('The Blueberry Show from the home screen', () => {
  it('records a finished play and shows its score on the card', async () => {
    storage.setItem(showSaveKey(1), finishedShowSave(1));
    open(6);
    fireEvent.click(screen.getByRole('button', { name: 'Continue: The Blueberry Show' }));
    const back = await gameReady();
    expect(screen.getByText('Final score')).toBeTruthy();
    expect(screen.getByText('The next Daily Level unlocks tomorrow.')).toBeTruthy();
    const saved = loadProgress(storage).show.results['1']!;
    expect(saved.score).toBeGreaterThan(0);
    const shared = await shareText();
    expect(shared.split('\n').slice(0, 3)).toEqual([
      '🫐 Blueberry Daily, Day 1 · The Blueberry Show',
      `${saved.score.toLocaleString('en-US')} points`,
      `Board ${saved.correctCount}/9`,
    ]);
    expect(shared).toMatch(/Final Clue (right, \+0|missed, -0)\n/);
    fireEvent.click(back);
    expect(cardBadge('The Blueberry Show')).toBe(`${saved.score.toLocaleString('en-US')} points`);
  }, 30_000);

  it('has a Back button while playing that keeps the play', async () => {
    open(6);
    fireEvent.click(screen.getByRole('button', { name: 'Play: The Blueberry Show' }));
    fireEvent.click(await screen.findByRole('button', { name: "Let's play!" }, LOAD));
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(cardBadge('The Blueberry Show')).toBe('In progress');
    expect(storage.getItem(showSaveKey(1))).toContain('"board"');
  }, 30_000);
});

describe('earlier days with five Games', () => {
  it('switches between every Game and replays a solved word without changing it', async () => {
    const { answer } = wordLevelForDay(1);
    open(6);
    fireEvent.click(screen.getByRole('button', { name: "Play: Blueberry's Word" }));
    await gameReady();
    typeWord(answer);
    await screen.findByText('You found it!', undefined, { timeout: 5_000 });
    cleanup();

    open(8);
    fireEvent.click(screen.getByRole('button', { name: 'Earlier days' }));
    const tabs = within(screen.getByRole('group', { name: 'Game' })).getAllByRole('button');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Rare Answers',
      'Sudoku',
      "Blueberry's Word",
      "Where's Blueberry?",
      'The Blueberry Show',
    ]);
    fireEvent.click(screen.getByRole('button', { name: "Blueberry's Word" }));
    const list = screen.getByRole('list', { name: "Earlier Blueberry's Word days" });
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual([
      expect.stringMatching(/^Day 2.*Not played$/),
      expect.stringMatching(/^Day 1.*Solved in 1$/),
    ]);

    fireEvent.click(within(list).getByRole('button', { name: /^Day 1\b/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Play again' }, LOAD));
    await gameReady();
    typeWord(wrongGuess(answer));
    typeWord(answer);
    await screen.findByText('You found it!', undefined, { timeout: 5_000 });
    await waitFor(() => expect(screen.getByText(/Your result for Day 1 stays Solved in 1\./)).toBeTruthy());
    // Shares the replay's own result, under the day it belongs to.
    expect(await shareText()).toMatch(/^🫐 Blueberry Daily, Day 1 · Blueberry's Word\n2\/6\n/);
    expect(loadProgress(storage).word.results['1']!.guessesUsed).toBe(1);
  }, 45_000);
});

describe("Lemon's Arcade", () => {
  it('opens from the home screen, keeps the page calm, and comes back', async () => {
    open(7);
    fireEvent.click(screen.getByRole('button', { name: "Open Lemon's Arcade" }));
    // The arcade is its own chunk, so it arrives a moment later.
    expect(await screen.findByRole('heading', { level: 1, name: "Lemon's Arcade" }, LOAD)).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(true);
    // Nothing daily about it: no day number on Lemon's side.
    expect(screen.queryByText(/^Day \d/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back to Blueberry Daily' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Day 2' })).toBeTruthy();
    expect(document.body.classList.contains('bb-page--calm')).toBe(false);
  });

  it('opens each arcade game and comes back to the list from it', async () => {
    open(7);
    fireEvent.click(screen.getByRole('button', { name: "Open Lemon's Arcade" }));
    fireEvent.click(await screen.findByRole('button', { name: "Play: Lemon's Lemonade Stand" }, LOAD));
    expect(await screen.findByRole('heading', { level: 1, name: "Lemon's Lemonade Stand" }, LOAD)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the arcade' }));
    fireEvent.click(screen.getByRole('button', { name: "Play: Lemon's Salon" }));
    expect(await screen.findByRole('heading', { level: 1, name: "Lemon's Salon" }, LOAD)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open the salon' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave the salon' }));
    expect(screen.getByRole('heading', { level: 1, name: "Lemon's Arcade" })).toBeTruthy();
    expect(screen.queryByText('Coming soon')).toBeNull();
  });

  it('keeps arcade saves apart from daily progress', async () => {
    open(7);
    fireEvent.click(screen.getByRole('button', { name: "Open Lemon's Arcade" }));
    fireEvent.click(await screen.findByRole('button', { name: "Play: Lemon's Lemonade Stand" }, LOAD));
    fireEvent.click(await screen.findByRole('button', { name: 'Open the stand' }, LOAD));
    fireEvent.click(screen.getByRole('button', { name: 'Close up' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sure?' }));
    expect(screen.getByRole('heading', { name: 'Closed for the day' })).toBeTruthy();
    expect(JSON.parse(storage.data.get('blueberry-daily:arcade:lemonade')!)).toMatchObject({ runs: 1 });
    expect(loadProgress(storage)).toEqual(markGreetingSeen(emptyProgress()));
  });
});
