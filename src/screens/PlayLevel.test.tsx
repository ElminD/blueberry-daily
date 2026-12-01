import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { LevelResults, PlayState } from '../game/play';
import { makeLevel } from '../levels/test-level';
import { PlayLevel } from './PlayLevel';
import { CLOCK_INTERVAL_MS } from './usePromptClock';

/** A clock the test moves by hand, together with the fake interval timer. */
let clockMs = 0;
const now = () => clockMs;

beforeEach(() => {
  vi.useFakeTimers();
  clockMs = 0;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Lets `ms` of real time pass, firing the clock's interval along the way. */
function advance(ms: number) {
  for (let passed = 0; passed < ms; passed += CLOCK_INTERVAL_MS) {
    act(() => {
      clockMs += CLOCK_INTERVAL_MS;
      vi.advanceTimersByTime(CLOCK_INTERVAL_MS);
    });
  }
}

function answerField() {
  return screen.getByRole('textbox', { name: 'Your answer' }) as HTMLInputElement;
}

function type(text: string) {
  fireEvent.change(answerField(), { target: { value: text } });
}

function submitWithEnter(text: string) {
  type(text);
  fireEvent.submit(answerField().form!);
}

function renderPlay(props: Partial<Parameters<typeof PlayLevel>[0]> = {}) {
  const onFinished = vi.fn<(results: LevelResults) => void>();
  render(<PlayLevel level={makeLevel(1)} onFinished={onFinished} now={now} {...props} />);
  return { onFinished };
}

function status() {
  return screen.getByRole('status').textContent;
}

test('shows the first Prompt with its Category, position and a full timer', () => {
  renderPlay();
  expect(screen.getByText('A dog breed')).toBeTruthy();
  expect(screen.getByText('Animals')).toBeTruthy();
  expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
  const timer = screen.getByRole('progressbar', { name: 'Time left' });
  expect(timer.getAttribute('aria-valuetext')).toBe('30 seconds left');
  expect(document.activeElement).toBe(answerField());
});

test('the timer counts down from measured time', () => {
  renderPlay();
  advance(12_000);
  const timer = screen.getByRole('progressbar', { name: 'Time left' });
  expect(timer.getAttribute('aria-valuetext')).toBe('18 seconds left');
  expect(timer.getAttribute('aria-valuenow')).toBe('60');
});

test('an accepted answer shows the outcome with its tier and points', () => {
  renderPlay();
  type('whippet');
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByRole('heading', { name: 'Whippet' })).toBeTruthy();
  expect(screen.getByText('Rare')).toBeTruthy();
  expect(screen.getByText('+3')).toBeTruthy();
  expect(status()).toBe('Whippet. Rare, 3 points.');
  const next = screen.getByRole('button', { name: 'Next' });
  expect(document.activeElement).toBe(next);
});

test('a typo match shows the corrected spelling', () => {
  renderPlay();
  submitWithEnter('dachsund');
  expect(screen.getByRole('heading', { name: 'Dachshund' })).toBeTruthy();
  expect(screen.getByText('You typed “dachsund”, counted as Dachshund.')).toBeTruthy();
});

test('a miss says it is not on the list, clears the field and keeps focus', () => {
  renderPlay();
  submitWithEnter('Kale');
  expect(screen.getByText('Not on the list')).toBeTruthy();
  expect(screen.getByText('“Kale”')).toBeTruthy();
  expect(status()).toBe('Not on the list: Kale');
  expect(answerField().value).toBe('');
  expect(document.activeElement).toBe(answerField());
  // The miss is kept as a badge and the Prompt is still open.
  expect(screen.getAllByText('Kale')).toHaveLength(1);
  expect(screen.getByText('Prompt 1 of 7')).toBeTruthy();
});

test('a repeated miss is announced again', () => {
  renderPlay();
  submitWithEnter('Kale');
  const first = screen.getByRole('status').firstElementChild;
  submitWithEnter('kale');
  const second = screen.getByRole('status').firstElementChild;
  expect(second).not.toBe(first);
  expect(status()).toBe('Not on the list: kale');
  // Still only one miss badge.
  expect(screen.getAllByText('Kale')).toHaveLength(1);
});

test("running out of time shows Time's up with 0 points", () => {
  renderPlay();
  advance(30_000);
  expect(screen.getByRole('heading', { name: "Time's up" })).toBeTruthy();
  expect(screen.getByText('No answer this time. 0 points.')).toBeTruthy();
  expect(status()).toBe("Time's up. 0 points.");
});

test('time spent hidden counts when the page is visible again', () => {
  renderPlay();
  advance(1_000);
  // The tab was in the background for 40 seconds and the interval never fired.
  clockMs += 40_000;
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(screen.getByRole('heading', { name: "Time's up" })).toBeTruthy();
});

test('the clock stops while an outcome shows and restarts full for the next Prompt', () => {
  renderPlay();
  advance(5_000);
  submitWithEnter('Beagle');
  advance(60_000);
  expect(screen.getByRole('heading', { name: 'Beagle' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Prompt 2 of 7')).toBeTruthy();
  expect(screen.getByRole('progressbar').getAttribute('aria-valuetext')).toBe('30 seconds left');
  expect(document.activeElement).toBe(answerField());
});

test('playing through all 7 Prompts calls onFinished with the right total', () => {
  const { onFinished } = renderPlay();
  // Points: Whippet 3, Chanel 1, Cheshire 5, (timeout) 0, Folklore 2, Maru 2, Tuna 1.
  const plan = ['Whippet', 'Chanel', 'Cheshire', null, 'folklore', 'Maru', 'Tuna'];
  plan.forEach((answer, index) => {
    if (answer === null) advance(30_000);
    else submitWithEnter(answer);
    const label = index === plan.length - 1 ? 'See results' : 'Next';
    fireEvent.click(screen.getByRole('button', { name: label }));
  });
  expect(onFinished).toHaveBeenCalledTimes(1);
  const results = onFinished.mock.calls[0]![0];
  expect(results.total).toBe(14);
  expect(results.max).toBe(35);
  expect(results.finished).toBe(true);
  expect(results.prompts[3]!.outcome?.status).toBe('timed-out');
});

test('resumes from a saved state and reports every new state', () => {
  const saved: PlayState[] = [];
  const level = makeLevel(1);
  renderPlay({ level, onStateChange: (state) => saved.push(state) });
  submitWithEnter('Poodle');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  const last = saved.at(-1)!;
  expect(last.promptIndex).toBe(1);
  cleanup();

  // A reload restores from JSON.
  const restored = JSON.parse(JSON.stringify(last)) as PlayState;
  renderPlay({ level, initialState: restored });
  expect(screen.getByText('Prompt 2 of 7')).toBeTruthy();
  expect(screen.getByText('A luxury fashion house')).toBeTruthy();
});

test('shows no Back button unless a way out is given', () => {
  renderPlay();
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
});

test('Back leaves the Level from a Prompt and from an outcome', () => {
  const onBack = vi.fn();
  renderPlay({ onBack });
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(onBack).toHaveBeenCalledTimes(1);

  submitWithEnter('Labrador');
  expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(onBack).toHaveBeenCalledTimes(2);
});

test('each outcome shows the dive: how much deeper this answer took him and where he is now', () => {
  renderPlay();
  submitWithEnter('Labrador');
  expect(screen.getByText('Blueberry dives 1 cracker deeper')).toBeTruthy();
  expect(screen.getByText(/^Now 1 cracker deep of \d+$/)).toBeTruthy();
  expect(screen.getByTestId('dive-scene').getAttribute('data-depth')).toBe('1');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  advance(31_000);
  expect(screen.getByText('Blueberry stays put, crunching')).toBeTruthy();
  expect(screen.getByTestId('dive-scene').getAttribute('data-depth')).toBe('1');
});

function blueberry(name: string) {
  return screen.getByRole('img', { name: `Blueberry, ${name}` });
}

test('Blueberry watches from the header, sad at a miss, wide-eyed when time runs low', () => {
  renderPlay({ onBack: () => {} });
  expect(blueberry('watching')).toBeTruthy();
  submitWithEnter('Not a dog');
  expect(blueberry('sad')).toBeTruthy();
  advance(21_000);
  expect(blueberry('wide-eyed')).toBeTruthy();
});

test('Blueberry is happy on a match and sad when time runs out', () => {
  renderPlay();
  submitWithEnter('Poodle');
  expect(blueberry('happy')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(blueberry('watching')).toBeTruthy();
  advance(31_000);
  expect(blueberry('sad')).toBeTruthy();
});
test('the bag is the whole play screen: hidden from screen readers, and gone once the Level is finished', () => {
  const { onFinished } = renderPlay();
  const scene = screen.getByTestId('dive-scene');
  expect(scene.querySelector('.dive-scene__crackers')?.getAttribute('aria-hidden')).toBe('true');
  expect(scene.getAttribute('data-depth')).toBe('0');
  expect(document.querySelector('.play-screen--dive')).toBeTruthy();
  for (let i = 0; i < 7; i++) {
    advance(31_000);
    fireEvent.click(screen.getByRole('button', { name: i < 6 ? 'Next' : 'See results' }));
  }
  expect(onFinished).toHaveBeenCalled();
  expect(screen.queryByTestId('dive-scene')).toBeNull();
});

test('the cats in the bag wear their countdown outfits, and a tap changes them and is remembered', () => {
  localStorage.setItem('blueberry-daily:wardrobe', JSON.stringify({ blueberry: 'tie', lemon: 'none', face: 'awe' }));
  renderPlay();
  const blueberry = screen.getByRole('button', { name: "Change Blueberry's outfit" });
  const lemon = screen.getByRole('button', { name: "Change Lemon's outfit" });
  expect(blueberry.getAttribute('data-outfit')).toBe('tie');
  expect(lemon.getAttribute('data-outfit')).toBe('none');

  fireEvent.click(blueberry);
  fireEvent.click(lemon);
  expect(blueberry.getAttribute('data-outfit')).toBe('pajamas');
  expect(lemon.getAttribute('data-outfit')).toBe('tie');
  expect(JSON.parse(localStorage.getItem('blueberry-daily:wardrobe')!)).toEqual({ blueberry: 'pajamas', lemon: 'tie', face: 'awe' });
  localStorage.clear();
});

test('tapping a cat does not take focus from the answer field', () => {
  renderPlay();
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  screen.getByRole('button', { name: "Change Blueberry's outfit" }).dispatchEvent(down);
  expect(down.defaultPrevented).toBe(true);
});
