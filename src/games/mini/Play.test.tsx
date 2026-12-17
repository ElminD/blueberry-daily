import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Play } from './Play';
import { layoutOf, parse } from './rules';
import { PUZZLES } from './puzzles';

const layout = layoutOf(PUZZLES[0]);
const FIRST = layout.solution.search(/[^#]/);
const FIRST_LETTER = layout.solution[FIRST];
const FIRST_NAME = `Row ${Math.floor(FIRST / 5) + 1}, column ${(FIRST % 5) + 1}, number ${layout.numbers[FIRST]}`;

function setup(saved: string | null = null) {
  const onSave = vi.fn();
  const onFinished = vi.fn();
  const onBack = vi.fn();
  const view = render(
    <StrictMode>
      <Play day={12} puzzle={1} saved={saved} onSave={onSave} onFinished={onFinished} onBack={onBack} />
    </StrictMode>,
  );
  return { onSave, onFinished, onBack, view };
}

const key = (ch: string) => fireEvent.click(screen.getByRole('button', { name: ch.toUpperCase() }));
const lastSave = (onSave: ReturnType<typeof vi.fn>) => onSave.mock.calls[onSave.mock.calls.length - 1][0] as string;

/** Tap a square, and again if that turned the clue to Down. */
function selectAcross(cell: number) {
  const name = new RegExp(`^Row ${Math.floor(cell / 5) + 1}, column ${(cell % 5) + 1}`);
  fireEvent.click(screen.getByLabelText(name));
  if (/Down/.test(document.querySelector('.g-mini-clue__text')!.textContent ?? '')) fireEvent.click(screen.getByLabelText(name));
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Tiny Crossword play', () => {
  it('plays a puzzle to the end and reports it once', () => {
    const { onFinished, onSave } = setup();
    expect(screen.getByText(/Across|Down/)).toBeTruthy();
    for (const entry of layout.entries.filter((e) => e.dir === 'A')) {
      selectAcross(entry.cells[0]);
      for (const ch of entry.answer) key(ch);
    }
    expect(lastSave(onSave).split('|')[7]).toBe('s');
    expect(onFinished).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0];
    expect(detail.shown).toBe(false);
    expect(detail.checks).toBe(0);
  });

  it('says when it is full but wrong, and Check marks the square and counts', () => {
    const { onFinished, onSave } = setup();
    for (const entry of layout.entries.filter((e) => e.dir === 'A')) {
      selectAcross(entry.cells[0]);
      for (const ch of entry.answer.replace(/^./, 'z')) key(ch);
    }
    expect(screen.getByRole('status').textContent).toMatch(/something is off/);
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByRole('status').textContent).toMatch(/squares are wrong|square is wrong/);
    expect(screen.getAllByLabelText(/checked and wrong/).length).toBeGreaterThan(0);
    // A double tap with nothing changed is still one Check.
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(parse(layout, lastSave(onSave), Date.now())!.checks).toBe(1);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onFinished).not.toHaveBeenCalled();
  });

  it('Show answers needs a second tap and ends with the shown flag', () => {
    const { onFinished } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Show answers' }));
    expect(onFinished).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sure?' }));
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0].shown).toBe(true);
  });

  it('resumes where she left off, and the clock keeps what it had', () => {
    const first = setup();
    key(FIRST_LETTER);
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    const text = lastSave(first.onSave);
    first.view.unmount();
    const second = setup(text);
    expect(screen.getByLabelText(new RegExp(`^${FIRST_NAME}, ${FIRST_LETTER.toUpperCase()}`))).toBeTruthy();
    const clock = screen.getByRole('timer').getAttribute('aria-label')!;
    expect(clock).toMatch(/Time 0:0[4-9]/);
    expect(second.onFinished).not.toHaveBeenCalled();
  });

  it('starts fresh from damaged saved text', () => {
    setup('mini1|garbage');
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time 0:00');
  });

  it('reports a finished save straight away, once', () => {
    const first = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Show answers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sure?' }));
    const text = lastSave(first.onSave);
    first.view.unmount();
    const second = setup(text);
    expect(second.onFinished).toHaveBeenCalledTimes(1);
  });

  it('works from a physical keyboard', () => {
    setup();
    fireEvent.keyDown(window, { key: FIRST_LETTER });
    expect(screen.getByLabelText(new RegExp(`^${FIRST_NAME}, ${FIRST_LETTER.toUpperCase()}`))).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(screen.getByLabelText(new RegExp(`^${FIRST_NAME}, empty`))).toBeTruthy();
  });

  it('the clock keeps running while the page is hidden', () => {
    setup();
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(65_000);
    });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByRole('timer').getAttribute('aria-label')).toBe('Time 1:05');
  });

  it('Enter on a focused button presses it instead of moving the clue', () => {
    setup();
    key(FIRST_LETTER);
    const clue = document.querySelector('.g-mini-clue__text')!.textContent;
    const checkButton = screen.getByRole('button', { name: 'Check' });
    fireEvent.keyDown(checkButton, { key: 'Enter' });
    expect(document.querySelector('.g-mini-clue__text')!.textContent).toBe(clue);
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(document.querySelector('.g-mini-clue__text')!.textContent).not.toBe(clue);
  });

  it('Back leaves', () => {
    const { onBack } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
  });
});
