import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FINISH_DELAY_MS, Play } from './Play';
import { puzzleFor } from './puzzles';
import { Result } from './Result';
import type { GroupsDetail } from './score';

const data = puzzleFor(1);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(saved: string | null = null) {
  const saves: string[] = [];
  const onFinished = vi.fn<(detail: unknown) => void>();
  const view = render(
    <StrictMode>
      <Play day={12} puzzle={1} saved={saved} onSave={(t) => saves.push(t)} onFinished={onFinished} onBack={() => {}} />
    </StrictMode>,
  );
  return { saves, onFinished, view };
}

const tile = (text: string) => screen.getByRole('button', { name: new RegExp(`^${text}$`, 'i') });
const pick = (tiles: readonly string[]) => tiles.forEach((t) => fireEvent.click(tile(t)));
const check = () => fireEvent.click(screen.getByRole('button', { name: 'Check' }));

describe('Four of a Kind play', () => {
  test('plays a puzzle to the end with one mistake', () => {
    const { saves, onFinished } = setup();
    // The board has all 16 tiles and the Check button waits for four.
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(16);
    expect((screen.getByRole('button', { name: 'Check' }) as HTMLButtonElement).disabled).toBe(true);

    // One away: three right and one wrong.
    pick([...data.groups[0].tiles.slice(0, 3), data.groups[1].tiles[0]]);
    check();
    expect(screen.getByRole('status').textContent).toMatch(/One away/);
    expect(screen.getByRole('status').textContent).toMatch(/3 mistakes left/);

    // The same guess again is refused and costs nothing.
    pick([...data.groups[0].tiles.slice(0, 3), data.groups[1].tiles[0]]);
    check();
    expect(screen.getByRole('status').textContent).toMatch(/already tried/);
    expect(screen.getByRole('status').textContent).not.toMatch(/mistakes left/);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    pick(data.groups[0].tiles);
    check();
    expect(screen.getByRole('status').textContent).toMatch(/Yes! Planets/);
    expect(screen.getByRole('group', { name: /yellow group/i })).toBeTruthy();

    pick(data.groups[1].tiles);
    check();
    pick(data.groups[2].tiles);
    check();
    // The last group is found for her.
    expect(screen.getByRole('status').textContent).toMatch(/found them all/);
    expect(screen.getAllByRole('group').length).toBe(4);
    expect(saves.length).toBeGreaterThan(5);
    expect(onFinished).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 10));
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0] as GroupsDetail;
    expect(detail.solved).toBe(true);
    expect(detail.rows).toHaveLength(5);
    expect(detail.rows[0]).toEqual([0, 0, 0, 1]);

    cleanup();
    render(<Result day={12} puzzle={1} detail={detail} band="good" footer={<p>footer here</p>} />);
    expect(screen.getByText(/1 mistake on the way/)).toBeTruthy();
    expect(screen.getByText('footer here')).toBeTruthy();
    expect(screen.getAllByRole('group', { name: /group,/ })).toHaveLength(4);
  });

  test('a reload lands where she was, mistakes included', () => {
    const first = setup();
    pick(data.groups[0].tiles);
    check();
    pick([data.groups[1].tiles[0], data.groups[1].tiles[1], data.groups[2].tiles[0], data.groups[3].tiles[0]]);
    check();
    pick([data.groups[1].tiles[2]]);
    const saved = first.saves[first.saves.length - 1];
    first.view.unmount();

    setup(saved);
    expect(screen.getByRole('group', { name: /yellow group/i })).toBeTruthy();
    expect(screen.getByRole('status').textContent).not.toMatch(/mistakes left/);
    expect(screen.getByText('3', { selector: 'span[aria-hidden="true"]' })).toBeTruthy();
    expect(tile(data.groups[1].tiles[2]).getAttribute('aria-pressed')).toBe('true');
  });

  test('four mistakes end it, the rest are shown, and it reports once', () => {
    const { onFinished } = setup();
    // Four different wrong guesses, one tile swapped each time.
    const [a, b, c, d] = data.groups.map((g) => g.tiles);
    const guesses = [
      [a[0], b[0], c[0], d[0]],
      [a[1], b[1], c[1], d[1]],
      [a[2], b[2], c[2], d[2]],
      [a[3], b[3], c[3], d[3]],
    ];
    for (const g of guesses) {
      pick(g);
      check();
    }
    expect(screen.getAllByRole('group').length).toBe(4);
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 10));
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0] as GroupsDetail;
    expect(detail.solved).toBe(false);
    cleanup();
    render(<Result day={12} puzzle={1} detail={detail} band="low" footer={null} />);
    expect(screen.getByText(/You found 0 of 4 groups/)).toBeTruthy();
  });

  test('a finished save reports straight away, once, and damaged text starts fresh', () => {
    const first = setup();
    pick(data.groups[0].tiles);
    check();
    pick(data.groups[1].tiles);
    check();
    pick(data.groups[2].tiles);
    check();
    const saved = first.saves[first.saves.length - 1];
    first.view.unmount();

    const { onFinished } = setup(saved);
    expect(onFinished).toHaveBeenCalledTimes(1);
    cleanup();

    setup('{"v":1,"o":"junk"}');
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(16);
  });

  test('Clear drops the picks and Shuffle keeps every tile', () => {
    setup();
    pick(data.groups[0].tiles.slice(0, 2));
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(16);
  });
});
