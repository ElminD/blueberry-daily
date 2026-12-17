import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FINISH_DELAY_MS, Play } from './Play';
import { Result } from './Result';
import { CELLS, MAX_SWAPS, minSwaps, newState, parse, serialize, swapTiles, type SwapDetail } from './rules';
import { puzzleFor } from './puzzles';
import { score } from './score';

const { solution, start } = puzzleFor(1);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function setup(saved: string | null = null, strict = false) {
  const onSave = vi.fn();
  const onFinished = vi.fn();
  const onBack = vi.fn();
  const tree = <Play day={12} puzzle={1} saved={saved} onSave={onSave} onFinished={onFinished} onBack={onBack} />;
  const view = render(strict ? <StrictMode>{tree}</StrictMode> : tree);
  const tile = (n: number) => view.container.querySelector(`[data-tile="${n}"]`) as HTMLButtonElement;
  const tap = (a: number, b: number) => {
    fireEvent.click(tile(a));
    fireEvent.click(tile(b));
  };
  return { ...view, onSave, onFinished, onBack, tile, tap };
}

/** The next swap on a shortest path: one that brings the fewest-swaps count down by one. */
function nextSwap(grid: string): [number, number] {
  const need = minSwaps(grid, solution);
  for (let a = 0; a < 21; a++) {
    for (let b = a + 1; b < 21; b++) {
      if (grid[a] === grid[b] || grid[a] === solution[a] || grid[b] === solution[b]) continue;
      const letters = [...grid];
      [letters[a], letters[b]] = [letters[b], letters[a]];
      if (minSwaps(letters.join(''), solution) === need - 1) return [a, b];
    }
  }
  throw new Error('no swap found');
}

describe('playing a puzzle', () => {
  test('tap two tiles to swap them; the count and the save follow', () => {
    const { tile, tap, onSave, getByText } = setup();
    const [a, b] = nextSwap(start);
    const before = [tile(a).textContent, tile(b).textContent];
    expect(getByText('15 swaps left')).toBeTruthy();
    tap(a, b);
    expect(tile(a).textContent).toBe(before[1]);
    expect(tile(b).textContent).toBe(before[0]);
    expect(getByText('14 swaps left')).toBeTruthy();
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(parse(onSave.mock.calls[0][0], start, solution)?.swaps).toBe(1);
  });

  test('a tile that is right cannot be picked up or swapped', () => {
    const { tile, tap, onSave } = setup();
    const locked = CELLS.findIndex((_, i) => start[i] === solution[i]);
    const other = CELLS.findIndex((_, i) => start[i] !== solution[i]);
    expect(locked).toBeGreaterThanOrEqual(0);
    expect(tile(locked).getAttribute('aria-label')).toContain('locked');
    tap(other, locked);
    tap(locked, other);
    expect(onSave).not.toHaveBeenCalled();
    expect(tile(locked).textContent).toBe(start[locked].toUpperCase());
  });

  test('the same letter twice changes nothing and costs nothing', () => {
    const { tile, tap, onSave } = setup();
    const pair = CELLS.flatMap((_, a) => CELLS.map((__, b) => [a, b] as const)).find(
      ([a, b]) => a < b && start[a] === start[b] && start[a] !== solution[a] && start[b] !== solution[b],
    );
    if (!pair) return; // this puzzle has no such pair
    tap(pair[0], pair[1]);
    expect(onSave).not.toHaveBeenCalled();
    expect(tile(pair[0])).toBeTruthy();
  });

  test('tapping the chosen tile again lets it go', () => {
    const { tile, tap, onSave } = setup();
    const [a, b] = nextSwap(start);
    fireEvent.click(tile(a));
    expect(tile(a).className).toContain('selected');
    fireEvent.click(tile(a));
    expect(tile(a).className).not.toContain('selected');
    tap(a, b);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test('dragging one tile onto another swaps them', () => {
    const { container, tile, onSave } = setup();
    const board = container.querySelector('.g-swap-board') as HTMLElement;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 500, right: 500, bottom: 500, x: 0, y: 0, toJSON() {} });
    const [a, b] = nextSwap(start);
    const [ra, ca] = CELLS[a];
    const [rb, cb] = CELLS[b];
    const centre = (r: number, c: number) => ({ clientX: c * 100 + 50, clientY: r * 100 + 50 });
    // jsdom has no PointerEvent, so make plain events that carry the position.
    const pointer = (type: string, at: { clientX: number; clientY: number }) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { ...at, pointerId: 1 });
      act(() => void tile(a).dispatchEvent(event));
    };
    pointer('pointerdown', centre(ra, ca));
    pointer('pointermove', centre(rb, cb));
    pointer('pointerup', centre(rb, cb));
    // The click that follows a drag is not a tap.
    fireEvent.click(tile(a));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(parse(onSave.mock.calls[0][0], start, solution)?.grid[b]).toBe(start[a]);
  });

  test('near the edge: a small overshoot still lands on the edge tile, a far one calls it off', () => {
    const { container, tile, onSave } = setup();
    const board = container.querySelector('.g-swap-board') as HTMLElement;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 500, right: 500, bottom: 500, x: 0, y: 0, toJSON() {} });
    // A tile that can move, and a wrong tile in the bottom row to drop it on.
    const b = [16, 17, 18, 19, 20].find((t) => start[t] !== solution[t])!;
    const a = CELLS.findIndex((_, i) => i !== b && start[i] !== solution[i] && start[i] !== start[b]);
    const [ra, ca] = CELLS[a];
    const from = { clientX: ca * 100 + 50, clientY: ra * 100 + 50 };
    const pointer = (type: string, at: { clientX: number; clientY: number }) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { ...at, pointerId: 1 });
      act(() => void tile(a).dispatchEvent(event));
    };
    // Far below the board: nothing happens.
    pointer('pointerdown', from);
    pointer('pointermove', { clientX: CELLS[b][1] * 100 + 50, clientY: 700 });
    pointer('pointerup', { clientX: CELLS[b][1] * 100 + 50, clientY: 700 });
    fireEvent.click(tile(a));
    expect(onSave).not.toHaveBeenCalled();
    // Just below the board, under the target: it swaps.
    pointer('pointerdown', from);
    pointer('pointermove', { clientX: CELLS[b][1] * 100 + 50, clientY: 530 });
    expect(tile(b).className).toContain('target');
    pointer('pointerup', { clientX: CELLS[b][1] * 100 + 50, clientY: 530 });
    fireEvent.click(tile(a));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(parse(onSave.mock.calls[0][0], start, solution)?.grid[b]).toBe(start[a]);
  });

  test('a tile that is right is not offered as a place to drop', () => {
    const { container, tile } = setup();
    const board = container.querySelector('.g-swap-board') as HTMLElement;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 500, right: 500, bottom: 500, x: 0, y: 0, toJSON() {} });
    const locked = CELLS.findIndex((_, i) => start[i] === solution[i]);
    const a = CELLS.findIndex((_, i) => start[i] !== solution[i]);
    const at = { clientX: CELLS[locked][1] * 100 + 50, clientY: CELLS[locked][0] * 100 + 50 };
    const pointer = (type: string, p: { clientX: number; clientY: number }) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { ...p, pointerId: 1 });
      act(() => void tile(a).dispatchEvent(event));
    };
    pointer('pointerdown', { clientX: CELLS[a][1] * 100 + 50, clientY: CELLS[a][0] * 100 + 50 });
    pointer('pointermove', at);
    expect(tile(locked).className).not.toContain('target');
    pointer('pointerup', at);
  });

  test('plays a whole puzzle in ten swaps and reports it once, after the pause', () => {
    const { tap, onFinished, onSave } = setup(null, true);
    let state = newState(start, solution);
    for (let n = 0; n < 10; n++) {
      const [a, b] = nextSwap(state.grid);
      tap(a, b);
      const out = swapTiles(state, solution, a, b);
      if (!out.ok) throw new Error('expected a swap');
      state = out.state;
    }
    expect(state.grid).toBe(solution);
    expect(onSave).toHaveBeenCalledTimes(10);
    expect(onFinished).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS + 50));
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0] as SwapDetail;
    expect(detail).toMatchObject({ solved: true, swaps: 10, words: 6 });
    expect(score.read(detail)).not.toBeNull();
    expect(score.points(detail)).toBe(100);
  });
});

describe('saving and resuming', () => {
  test('reopening lands on the same board', () => {
    const first = setup();
    const [a, b] = nextSwap(start);
    first.tap(a, b);
    const text = first.onSave.mock.calls[0][0] as string;
    const letters = [first.tile(a).textContent, first.tile(b).textContent];
    first.unmount();
    const second = setup(text);
    expect(second.tile(a).textContent).toBe(letters[0]);
    expect(second.tile(b).textContent).toBe(letters[1]);
    expect(second.getByText('14 swaps left')).toBeTruthy();
  });

  test('damaged saved text starts fresh', () => {
    for (const text of ['nonsense', '1:short:3:...', `1:${'z'.repeat(21)}:2:${'.'.repeat(21)}`]) {
      const { tile, getByText, unmount } = setup(text);
      expect(tile(0).textContent).toBe(start[0].toUpperCase());
      expect(getByText('15 swaps left')).toBeTruthy();
      unmount();
    }
  });

  test('a finished save reports at once, exactly once, even in StrictMode', () => {
    const lostText = serialize({ ...newState(start, solution), swaps: MAX_SWAPS });
    const { onFinished } = setup(lostText, true);
    expect(onFinished).toHaveBeenCalledTimes(1);
    const detail = onFinished.mock.calls[0][0] as SwapDetail;
    expect(detail.solved).toBe(false);
    expect(detail.swaps).toBe(15);
    expect(score.read(detail)).not.toBeNull();
  });

  test('a loss: no more swaps once the last is used', () => {
    const lostText = serialize({ ...newState(start, solution), swaps: MAX_SWAPS });
    const { tap, onSave, getByText } = setup(lostText);
    const [a, b] = nextSwap(start);
    tap(a, b);
    expect(onSave).not.toHaveBeenCalled();
    expect(getByText('0 swaps left')).toBeTruthy();
  });
});

describe('the results', () => {
  test('show the lattice and the words whether she won or lost', () => {
    const detail: SwapDetail = { solved: false, swaps: 15, words: 1, locks: CELLS.map((_, i) => (i < 5 ? 4 : -1)) };
    const { container, getByText } = render(<Result day={12} puzzle={1} detail={detail} band="low" footer={<p>footer</p>} />);
    const tiles = [...container.querySelectorAll('.g-swap-tile')].map((el) => el.textContent).join('');
    expect(tiles).toBe([...solution].join('').toUpperCase());
    expect(getByText('Out of swaps with 1 of 6 words right.')).toBeTruthy();
    expect(getByText('footer')).toBeTruthy();
  });
});
