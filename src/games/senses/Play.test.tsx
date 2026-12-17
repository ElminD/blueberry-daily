import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { puzzleFor } from './puzzle';
import { decodeState } from './rules';
import { Play } from './Play';
import { Result } from './Result';
import { READY_MS } from './shared';
import { score, type SensesDetail } from './score';

const PUZZLE = 1;

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'],
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup(saved: string | null = null, strict = false) {
  const saves: string[] = [];
  const onFinished = vi.fn<(detail: unknown) => void>();
  const onBack = vi.fn();
  const ui = (
    <Play day={12} puzzle={PUZZLE} saved={saved} onSave={(t) => saves.push(t)} onFinished={onFinished} onBack={onBack} />
  );
  const view = render(strict ? <StrictMode>{ui}</StrictMode> : ui);
  return { saves, onFinished, onBack, view };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const last = (saves: string[]) => decodeState(saves[saves.length - 1]);

/** Plays all five rounds, to the results button. */
function playAll(saves: string[]) {
  const p = puzzleFor(PUZZLE);
  // 1. Count
  click('Start');
  advance(READY_MS);
  advance(2100);
  fireEvent.change(screen.getByLabelText('How many treats'), { target: { value: String(p.count.count) } });
  click('Lock it in');
  expect(screen.getByText(`You said ${p.count.count}. There were ${p.count.count}.`)).toBeTruthy();
  click('Next round');
  // 2. Aim
  click('Start');
  advance(READY_MS);
  advance(2100);
  fireEvent.change(screen.getByLabelText('Where it lands, left to right'), { target: { value: String(p.aim.landingX) } });
  click('Lock it in');
  click('Next round');
  // 3. Angle
  click('Start');
  advance(READY_MS);
  advance(2600);
  fireEvent.change(screen.getByLabelText('Tail angle'), { target: { value: String(Math.round(p.angle.degrees)) } });
  click('Lock it in');
  click('Next round');
  // 4. Beat
  click('Start');
  advance(700 + 3 * p.beat.interval + 500);
  const pad = screen.getByRole('button', { name: 'Tap the pad to keep the beat' });
  for (let i = 0; i < 4; i++) {
    fireEvent.pointerDown(pad);
    if (i < 3) advance(p.beat.interval);
  }
  click('Next round');
  // 5. Halve
  click('Start');
  fireEvent.change(screen.getByLabelText('Where the line cuts'), { target: { value: '100' } });
  click('Cut here');
  expect(last(saves)?.step).toBe('reveal');
}

describe('playing a puzzle', () => {
  test('plays through all five rounds, saves each step, and finishes once with the answers scored', () => {
    const { saves, onFinished } = setup(null, true);
    playAll(saves);
    expect(onFinished).not.toHaveBeenCalled();
    click('See results');
    click('See results');
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = score.read(onFinished.mock.calls[0][0]) as SensesDetail;
    expect(detail).not.toBeNull();
    expect(detail.scores[0]).toBe(100);
    expect(detail.scores[1]).toBeGreaterThanOrEqual(99);
    expect(detail.scores[2]).toBeGreaterThanOrEqual(90);
    expect(detail.scores[3]).toBe(100);
    expect(last(saves)?.answers).toHaveLength(5);
  });

  test('saves before a round is shown, and a reload does not show it again', () => {
    const first = setup();
    click('Start');
    // The save already says the round was shown, before any of it has appeared on a timer.
    expect(last(first.saves)).toEqual({ answers: [], step: 'shown' });
    // A moment to get ready, with nothing shown and nothing to answer yet.
    expect(document.querySelectorAll('.g-senses-treat').length).toBe(0);
    expect(screen.getByText('Get ready...')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Lock it in' })).toBeNull();
    advance(READY_MS);
    expect(document.querySelectorAll('.g-senses-treat').length).toBe(puzzleFor(PUZZLE).count.count);
    expect(screen.queryByRole('button', { name: 'Lock it in' })).toBeNull();
    const savedText = first.saves[first.saves.length - 1];
    cleanup();

    const again = setup(savedText);
    expect(document.querySelectorAll('.g-senses-treat').length).toBe(0);
    expect(screen.getByText('You looked away. Make your best guess.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Lock it in' })).toBeTruthy();
    expect(again.onFinished).not.toHaveBeenCalled();
  });

  test('a reload after an answer comes back to the reveal and goes on from there', () => {
    const first = setup();
    click('Start');
    advance(READY_MS);
    advance(2100);
    click('Lock it in');
    const savedText = first.saves[first.saves.length - 1];
    expect(last(first.saves)?.step).toBe('reveal');
    cleanup();

    const again = setup(savedText);
    expect(screen.getByText(/You said 28\./)).toBeTruthy();
    click('Next round');
    expect(screen.getByText('Round 2 of 5: Aim')).toBeTruthy();
    expect(last(again.saves)).toEqual({ answers: [[28]], step: 'ready' });
  });

  test('damaged saved text starts fresh', () => {
    setup('{"v":1,"a":[[999]],"s":"reveal"}');
    expect(screen.getByText('Round 1 of 5: Count')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
  });

  test('Back leaves the puzzle', () => {
    const { onBack } = setup();
    click('Back');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test('with Reduce Motion, the aim round draws still dots and does not fly', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
    setup();
    click('Start');
    advance(READY_MS);
    advance(2100);
    click('Lock it in');
    click('Next round');
    click('Start');
    const dots = document.querySelectorAll('.g-senses-field--aim rect[fill="#c2476b"]');
    expect(dots.length).toBeGreaterThan(8);
    expect(screen.getByText(/Here is its path so far/)).toBeTruthy();
    // The mouse never flies.
    expect(document.querySelectorAll('.g-senses-field--aim g[transform]').length).toBe(0);
  });

  test('beat taps use pointer-down times, not render times', () => {
    const { saves } = setup('{"v":1,"a":[[20],[50],[40]],"s":"ready"}');
    click('Start');
    advance(700 + 3 * puzzleFor(PUZZLE).beat.interval + 500);
    const pad = screen.getByRole('button', { name: 'Tap the pad to keep the beat' });
    const interval = puzzleFor(PUZZLE).beat.interval;
    // Taps land exactly on the beat; the clock moves only in between, however React renders.
    for (let i = 0; i < 4; i++) {
      fireEvent.pointerDown(pad);
      if (i < 3) advance(interval);
    }
    const state = last(saves);
    expect(state?.step).toBe('reveal');
    const taps = state?.answers[3] ?? [];
    expect(taps).toHaveLength(4);
    taps.forEach((t, i) => expect(t).toBeCloseTo(i * interval, 0));
  });
});

describe('the results', () => {
  test('shows each round with what was right, and reads the footer', () => {
    const detail: SensesDetail = { scores: [90, 98, 75, 60, 40], facts: [16, 2, 5, 480, 46] };
    render(<Result day={12} puzzle={PUZZLE} detail={detail} band="good" footer={<button>Done</button>} />);
    expect(screen.getByText('73 points')).toBeTruthy();
    expect(screen.getByText(/You said 16\./)).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
  });
});
