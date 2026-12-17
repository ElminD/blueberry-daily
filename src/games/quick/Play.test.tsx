import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Play } from './Play';
import { QUESTIONS, parse, serialize } from './rules';
import { puzzleFor } from './questions';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Lets time pass, as a person needs a moment to read before tapping. */
function wait(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function setup(saved: string | null = null) {
  const saves: string[] = [];
  const onFinished = vi.fn();
  const view = render(
    <Play day={12} puzzle={1} saved={saved} onSave={(t) => saves.push(t)} onFinished={onFinished} onBack={() => {}} />,
  );
  return { saves, onFinished, view };
}

describe('Quick Ten screen', () => {
  test('plays ten questions to the end and reports once', () => {
    const { saves, onFinished } = setup();
    fireEvent.click(screen.getByText('Start'));
    const questions = puzzleFor(1);
    for (let i = 0; i < QUESTIONS; i += 1) {
      expect(screen.getByText(questions[i].q)).toBeTruthy();
      wait();
      fireEvent.click(screen.getByText(questions[i].c[questions[i].a]));
      expect(screen.getByRole('status').textContent).toContain('Right!');
      fireEvent.click(screen.getByText(i === QUESTIONS - 1 ? 'See results' : 'Next'));
    }
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0]).toEqual({ marks: '3333333333' });
    expect(parse(saves[saves.length - 1]).index).toBe(QUESTIONS);
  });

  test('a wrong choice shows the right answer and the extra fact', () => {
    setup();
    fireEvent.click(screen.getByText('Start'));
    const q = puzzleFor(1)[0];
    wait();
    fireEvent.click(screen.getByText(q.c[(q.a + 1) % 4]));
    const status = screen.getByRole('status').textContent ?? '';
    expect(status).toContain('Not quite.');
    expect(status).toContain(q.c[q.a]);
    expect(status).toContain(q.f);
  });

  test('reopening lands on the same question, and an expired one counts as missed', () => {
    const now = Date.now();
    const state = { index: 2, start: now - 3000, marks: '3W', pick: null };
    const first = setup(serialize(state));
    expect(screen.getByText('Question 3 of 10')).toBeTruthy();
    first.view.unmount();
    const old = setup(serialize({ ...state, start: now - 60_000 }));
    expect(screen.getByRole('status').textContent).toContain("Time's up.");
    expect(old.saves.length).toBeGreaterThan(0);
  });

  test('ticking past the deadline marks the question missed', () => {
    vi.useFakeTimers();
    try {
      const { saves } = setup();
      fireEvent.click(screen.getByText('Start'));
      act(() => {
        vi.advanceTimersByTime(10_500);
      });
      expect(parse(saves[saves.length - 1]).marks).toBe('M');
    } finally {
      vi.useRealTimers();
    }
  });

  test('a finished save reports straight away, also under StrictMode', async () => {
    const { StrictMode } = await import('react');
    const onFinished = vi.fn();
    render(
      <StrictMode>
        <Play
          day={12}
          puzzle={1}
          saved={serialize({ index: 10, start: 0, marks: '33W3M33333', pick: null })}
          onSave={() => {}}
          onFinished={onFinished}
          onBack={() => {}}
        />
      </StrictMode>,
    );
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0]).toEqual({ marks: '33W3M33333' });
  });

  test('a double tap on Start does not answer the first question', () => {
    const { saves } = setup();
    fireEvent.click(screen.getByText('Start'));
    const q = puzzleFor(1)[0];
    fireEvent.click(screen.getByText(q.c[0]));
    expect(parse(saves[saves.length - 1]).marks).toBe('');
    expect(screen.getByRole('status').textContent).toBe('');
    wait();
    fireEvent.click(screen.getByText(q.c[0]));
    expect(parse(saves[saves.length - 1]).marks).toHaveLength(1);
  });

  test('keys 1 to 4 answer and Enter moves on', () => {
    setup();
    fireEvent.click(screen.getByText('Start'));
    wait();
    const q = puzzleFor(1)[0];
    fireEvent.keyDown(window, { key: String(q.a + 1) });
    expect(screen.getByRole('status').textContent).toContain('Right!');
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(screen.getByText('Question 2 of 10')).toBeTruthy();
  });
});
