import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { ShowResult } from './play';
import { pickShowLevel, requestedShowDay, isShowRoute } from './ShowRoute';
import { ANNOUNCE_STEP_MS, ShowLevelPlay } from './ShowLevelPlay';
import { SHOW_STORAGE_KEY, type ShowStorage } from './storage';
import { makeShowLevel } from './test-level';

afterEach(cleanup);

function fakeStorage(): ShowStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

const level = makeShowLevel(1);

function renderPlay(storage: ShowStorage | null = fakeStorage()) {
  const onFinished = vi.fn<(result: ShowResult) => void>();
  const onDone = vi.fn<(result: ShowResult) => void>();
  const view = render(<ShowLevelPlay level={level} storage={storage} onFinished={onFinished} onDone={onDone} />);
  return { onFinished, onDone, view };
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Plays one board clue, picking the right choice or a wrong one. */
function playClue(column: number, row: number, right: boolean) {
  const value = (row + 1) * 100;
  click(`Column ${column + 1}, ${value} points`);
  // The Double Blueberry (column 3, 200 points on day 1) asks for a wager first: take the smallest.
  if (screen.queryByRole('region', { name: 'Double Blueberry' })) {
    fireEvent.click(within(screen.getByRole('group', { name: 'Your wager' })).getAllByRole('button')[0]!);
  }
  click(right ? `Right ${column}${row}` : `Wrong A${column}${row}`);
}

test('the intro welcomes her on the Birthday', () => {
  renderPlay();
  expect(screen.getByText(/Happy Birthday/)).toBeTruthy();
  expect(screen.getByRole('img', { name: /Blueberry sitting.*tie/ })).toBeTruthy();
});

test('a full play: board, reveal, wager, final and results', () => {
  const { onFinished, onDone } = renderPlay();
  click("Let's play!");
  expect(screen.getAllByRole('button', { name: /points$/ })).toHaveLength(9);

  // Wrong answer: the right choice and her pick are both marked.
  playClue(0, 0, false);
  expect(screen.getByRole('button', { name: /Right 00 \(Correct answer\)/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Wrong A00 \(Your pick\)/ })).toBeTruthy();
  expect(screen.getByText('Note for 0-0.')).toBeTruthy();
  click('Next');
  expect(screen.getByRole('img', { name: 'Column 1, 100 points: Wrong' })).toBeTruthy();

  for (let c = 0; c < 3; c += 1) {
    for (let r = 0; r < 3; r += 1) {
      if (c === 0 && r === 0) continue;
      playClue(c, r, true);
      click(c === 2 && r === 2 ? 'On to the final clue' : 'Next');
    }
  }

  // 1500 from the eight ordinary clues she got right, plus 400 wagered and won on the Double
  // Blueberry (she had 1200 when she found it, so the presets were 400, 800, 1200).
  // 1900 points: presets 0, 600, 1300, 1900.
  expect(screen.getByText('The Final')).toBeTruthy();
  click(/^600/);
  expect(screen.getByText('Sample final clue for day 1?')).toBeTruthy();
  click('Right F');
  expect(screen.getByText('Final note.')).toBeTruthy();
  click('See my results');

  expect(onFinished).toHaveBeenCalledTimes(1);
  const result = onFinished.mock.calls[0]![0];
  expect(result).toMatchObject({ score: 2500, boardScore: 1900, correctCount: 8, band: 'great' });
  expect(screen.getByText('2,500')).toBeTruthy();
  expect(screen.getByText('Double Blueberry: right! +400')).toBeTruthy();
  click('Done');
  expect(onDone).toHaveBeenCalledWith(result);
});

test('it resumes from storage after the app is closed', () => {
  const storage = fakeStorage();
  const first = renderPlay(storage);
  click("Let's play!");
  playClue(1, 2, true);
  expect(storage.data.get(SHOW_STORAGE_KEY)).toContain('"1-2":0');
  first.view.unmount();

  renderPlay(storage);
  // Back on the reveal, then the board shows the played tile.
  expect(screen.getByRole('button', { name: /Right 12 \(Correct answer\)/ })).toBeTruthy();
  click('Next');
  expect(screen.getByRole('img', { name: 'Column 2, 300 points: Right' })).toBeTruthy();
  expect(screen.getByLabelText('Score: 300')).toBeTruthy();
});

test('choices are shown in the same shuffled order every time', () => {
  renderPlay();
  click("Let's play!");
  click('Column 1, 100 points');
  const first = screen.getAllByRole('listitem').map((li) => li.textContent);
  cleanup();
  renderPlay();
  click("Let's play!");
  click('Column 1, 100 points');
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(first);
});

test('works without storage', () => {
  renderPlay(null);
  click("Let's play!");
  expect(screen.getAllByRole('button', { name: /points$/ })).toHaveLength(9);
});

test('?show parsing and Level choice', () => {
  expect(isShowRoute('?show')).toBe(true);
  expect(isShowRoute('?kit')).toBe(false);
  expect(requestedShowDay('?show')).toBeNull();
  expect(requestedShowDay('?show=5')).toBe(5);
  expect(requestedShowDay('?show=x')).toBeNull();
  const levels = new Map([1, 2, 3].map((d) => [d, makeShowLevel(d)]));
  expect(pickShowLevel(levels, 2, new Date(2026, 0, 1))?.day).toBe(2);
  expect(pickShowLevel(levels, 9, new Date(2026, 0, 1))).toBeNull();
  expect(pickShowLevel(levels, null, new Date(2026, 10, 1))?.day).toBe(1);
  expect(pickShowLevel(levels, null, new Date(2026, 11, 7, 9))?.day).toBe(2);
  expect(pickShowLevel(levels, null, new Date(2027, 5, 1))?.day).toBe(3);
  expect(pickShowLevel(new Map(), null, new Date())).toBeNull();
});

test('the host bounces for a right answer, slumps for a wrong one and winds up for the final clue', () => {
  const { view } = renderPlay();
  const cue = () => view.container.querySelector('.show-says .show-host')?.getAttribute('data-cue');
  click("Let's play!");
  click('Column 1, 100 points');
  expect(cue()).toBeNull();
  click('Wrong A00');
  expect(cue()).toBe('wrong');
  click('Next');
  playClue(0, 1, true);
  expect(cue()).toBe('right');
});

test('the Double Blueberry: a wager before the clue, won or lost with the answer', () => {
  renderPlay();
  click("Let's play!");
  playClue(0, 2, true); // 300 points, so she can wager up to 300.
  click('Next');

  click('Column 3, 200 points');
  expect(screen.getByRole('region', { name: 'Double Blueberry' })).toBeTruthy();
  expect(screen.getByText(/You found the Double Blueberry!/)).toBeTruthy();
  const wagers = within(screen.getByRole('group', { name: 'Your wager' })).getAllByRole('button');
  expect(wagers.map((button) => button.textContent)).toEqual(['100', '200', '300All in']);
  fireEvent.click(wagers[2]!);

  // The clue shows what is riding on it; a wrong answer loses the wager.
  expect(screen.getByText('Double Blueberry: 300')).toBeTruthy();
  click('Wrong A21');
  expect(screen.getByLabelText('Score: 0')).toBeTruthy();
});

test('Blueberry announces the Categories one at a time, and a tap on the board skips ahead', () => {
  vi.useFakeTimers();
  const realMatchMedia = window.matchMedia;
  window.matchMedia = ((query: string) => ({ matches: false, media: query })) as unknown as typeof window.matchMedia;
  try {
    renderPlay();
    click("Let's play!");
    expect(screen.getByText("Today's Categories! First up:")).toBeTruthy();
    expect(screen.getByText('Column 1!')).toBeTruthy();
    expect(document.querySelectorAll('.show-board__column--waiting')).toHaveLength(2);

    act(() => {
      vi.advanceTimersByTime(ANNOUNCE_STEP_MS);
    });
    expect(screen.getByText('Then:')).toBeTruthy();
    expect(screen.getByText('Column 2!')).toBeTruthy();

    // A tap on the board skips to the full board without opening a clue.
    click('Column 1, 100 points');
    expect(document.querySelectorAll('.show-board__column--waiting')).toHaveLength(0);
    expect(screen.getByText('0 of 9 played')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /points$/ })).toHaveLength(9);
  } finally {
    window.matchMedia = realMatchMedia;
    vi.useRealTimers();
  }
});
