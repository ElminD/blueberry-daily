import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ALL_GAMES } from '../index';
import { game } from './index';
import {
  NEW_TRAIL,
  adjacent,
  attempt,
  detailOf,
  isDone,
  itemsOf,
  nextSniff,
  parse,
  serialize,
  sniff,
  type SearchPuzzle,
} from './rules';
import { Play, START_LINE } from './Play';
import { PUZZLES, puzzleFor } from './puzzles';
import { Result } from './Result';
import { pointsFor, score } from './score';
import { problemsWith, readsWithOneTurn, setProblems, tracesOf } from './validate';

const first = PUZZLES[0];

afterEach(cleanup);

// jsdom has no PointerEvent: this one carries a position and an id, like a real one.
class TestPointerEvent extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, init: MouseEventInit & { pointerId?: number; pointerType?: string } = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? 'mouse';
  }
}
(window as unknown as { PointerEvent: typeof TestPointerEvent }).PointerEvent = TestPointerEvent;

describe('the puzzle set', () => {
  test('the count in index.ts matches the file, and the game is on', () => {
    expect(game.puzzles).toBe(PUZZLES.length);
    expect(PUZZLES.length).toBe(30);
    expect(ALL_GAMES.find((g) => g.id === 'search')?.puzzles).toBe(30);
  });

  test('every puzzle passes validate.ts, and no word or theme repeats', () => {
    expect(setProblems(PUZZLES)).toEqual([]);
  });

  test('puzzle numbers past the end start over', () => {
    expect(puzzleFor(31)).toBe(PUZZLES[0]);
    expect(puzzleFor(0)).toBe(PUZZLES[0]);
  });

  test('the validator really does catch damage', () => {
    const cloned = (): SearchPuzzle => JSON.parse(JSON.stringify(first));
    const swapped = cloned();
    swapped.grid = swapped.grid.slice(1) + swapped.grid[0];
    expect(problemsWith(swapped).length).toBeGreaterThan(0);

    const doubled = cloned();
    doubled.paths[1][0] = doubled.paths[2][0];
    expect(problemsWith(doubled).length).toBeGreaterThan(0);

    const short = cloned();
    short.words = short.words.slice(0, 5);
    expect(problemsWith(short).length).toBeGreaterThan(0);

    // A second place to trace a word: put a spare copy of its letters where it could also be read.
    expect(tracesOf('ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMNOPQRSTUV', 'ABC').length).toBe(2);

    // An L-shaped reading counts as easy to spot; a word that needs two turns does not.
    const grid = 'AB....' + '.C....' + '.D....' + '......'.repeat(5);
    expect(readsWithOneTurn(grid, 'ABCD')).toBe(true);
    expect(readsWithOneTurn('AB....' + '.C....' + 'D.....' + '......'.repeat(5), 'ABCD')).toBe(false);

    const said = cloned();
    said.hint = `Eat ${first.words[0].toLowerCase()} now`;
    expect(problemsWith(said).some((p) => p.includes('hint says'))).toBe(true);
  });
});

describe('rules', () => {
  const items = itemsOf(first);

  test('adjacent', () => {
    expect(adjacent(0, 1)).toBe(true);
    expect(adjacent(0, 7)).toBe(true);
    expect(adjacent(0, 6)).toBe(true);
    expect(adjacent(5, 6)).toBe(false); // the end of one row and the start of the next
    expect(adjacent(0, 0)).toBe(false);
    expect(adjacent(0, 2)).toBe(false);
  });

  test('finding words, repeats, misses and short paths', () => {
    const word = items[1];
    const found = attempt(first, NEW_TRAIL, word.path);
    expect(found.kind).toBe('found');
    if (found.kind !== 'found') return;
    expect(found.state.found).toEqual([1]);
    expect(attempt(first, found.state, word.path).kind).toBe('again');
    expect(attempt(first, NEW_TRAIL, word.path.slice(0, 2)).kind).toBe('short');
    // Backwards spells something else.
    expect(attempt(first, NEW_TRAIL, [...word.path].reverse()).kind).toBe('miss');
    // Not touching.
    expect(attempt(first, NEW_TRAIL, [0, 2, 4]).kind).toBe('miss');
    // A missed path never changes the state.
    expect(attempt(first, found.state, [0, 1, 2]).kind).not.toBe('found');
  });

  test('the Big Treat counts, and finishing needs every item', () => {
    let state = NEW_TRAIL;
    for (const item of items) {
      const result = attempt(first, state, item.path);
      expect(result.kind).toBe('found');
      if (result.kind === 'found') state = result.state;
    }
    expect(isDone(state, items.length)).toBe(true);
    expect(detailOf(state).order.length).toBe(items.length);
  });

  test('a Sniff picks one unfound word each time and runs out', () => {
    let state = NEW_TRAIL;
    const picks: number[] = [];
    for (let i = 0; i < items.length; i++) {
      const next = sniff(first, state);
      expect(next).not.toBeNull();
      state = next!;
      picks.push(state.sniffs[state.sniffs.length - 1]);
    }
    expect(new Set(picks).size).toBe(items.length);
    expect(sniff(first, state)).toBeNull();
    expect(nextSniff(first, state)).toBeNull();
  });
});

describe('saving', () => {
  test('round trip', () => {
    const state = { found: [3, 0, 2], sniffs: [4, 2] };
    expect(parse(serialize(state), 7)).toEqual(state);
  });

  test('damaged or impossible text starts fresh', () => {
    for (const bad of [null, '', 'nope', '{}', '{"f":"x","s":[]}', '{"f":[1,1],"s":[]}', '{"f":[9],"s":[]}', '{"f":[],"s":[-1]}', '{"f":[1.5],"s":[]}']) {
      expect(parse(bad, 7)).toEqual(NEW_TRAIL);
    }
  });
});

describe('scoring and reading', () => {
  const good = { order: [2, 0, 1, 3, 4, 5, 6], sniffs: [3] };

  test('points at both ends, never under 20', () => {
    expect(pointsFor(0)).toBe(100);
    expect(pointsFor(1)).toBe(88);
    expect(pointsFor(6)).toBe(28);
    expect(pointsFor(7)).toBe(20);
    expect(pointsFor(8)).toBe(20);
    expect(score.points(good)).toBe(88);
  });

  test('read accepts a real result', () => {
    expect(score.read(JSON.parse(JSON.stringify(good)))).toEqual(good);
    expect(score.read({ order: [0, 1, 2, 3, 4, 5, 6, 7, 8], sniffs: [] })).not.toBeNull();
  });

  test('read turns down what could not have happened', () => {
    const bad: unknown[] = [
      null,
      'x',
      42,
      {},
      { order: [0, 1, 2, 3, 4, 5], sniffs: [] }, // too few
      { order: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], sniffs: [] }, // too many
      { order: [0, 1, 2, 3, 4, 5, 5], sniffs: [] }, // repeat
      { order: [0, 1, 2, 3, 4, 5, 7], sniffs: [] }, // not a whole set
      { order: [0, 1, 2, 3, 4, 5, 6], sniffs: [2, 2] },
      { order: [0, 1, 2, 3, 4, 5, 6], sniffs: [7] },
      { order: [0, 1, 2, 3, 4, 5, 6], sniffs: [-1] },
      { order: [0, 1, 2, 3, 4, 5, '6'], sniffs: [] },
      { order: [0, 1, 2, 3, 4, 5, 6], sniffs: 'a' },
      { order: [0, 1, 2, 3, 4, 5, 6.5], sniffs: [] },
    ];
    for (const detail of bad) expect(score.read(detail)).toBeNull();
  });

  test('label and share never give an answer away', () => {
    const lines = game.share(good).join('\n');
    expect(lines).toContain('1 sniff');
    expect(lines).toContain('🟨');
    expect(game.label({ order: good.order, sniffs: [] })).toBe('All 7 found');
    const everything = JSON.stringify([game.label(good), lines]).toUpperCase();
    for (const p of PUZZLES) {
      for (const w of [p.big.replace(/ /g, ''), ...p.words, p.theme]) expect(everything).not.toContain(w.toUpperCase());
    }
  });
});

function clickPath(path: number[]) {
  const cells = path.map((cell) => document.querySelector<HTMLButtonElement>(`[data-cell="${cell}"]`)!);
  for (const button of cells) fireEvent.click(button);
  fireEvent.click(cells[cells.length - 1]);
}

describe('the screen', () => {
  const noop = () => undefined;

  test('a diagonal drag does not catch the neighboring letters', () => {
    render(<Play day={12} puzzle={1} saved={null} onSave={noop} onFinished={noop} onBack={noop} />);
    const board = document.querySelector<HTMLElement>('.g-search__board')!;
    // 6 by 8 squares, 50 pixels each, at the page's corner.
    board.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0, toJSON: () => ({}) });
    const at = (cell: number) => ({ clientX: (cell % 6) * 50 + 25, clientY: Math.floor(cell / 6) * 50 + 25, pointerId: 1, button: 0 });
    // From the middle of cell 7 (row 1, column 1) down and right to cell 14, through the shared corner.
    fireEvent.pointerDown(board, at(7));
    const picked = () => document.querySelectorAll('[aria-pressed="true"]').length;
    expect(picked()).toBe(1);
    // Right at the corner between cells 7, 8, 13 and 14: nothing is caught.
    fireEvent.pointerMove(board, { clientX: 100, clientY: 100, pointerId: 1 });
    expect(picked()).toBe(1);
    // A hair either side of the corner, still on the diagonal: still nothing new.
    fireEvent.pointerMove(board, { clientX: 94, clientY: 94, pointerId: 1 });
    expect(picked()).toBe(1);
    fireEvent.pointerMove(board, { clientX: 106, clientY: 106, pointerId: 1 });
    expect(picked()).toBe(1);
    // Arriving at the middle of the diagonal neighbor adds exactly that one.
    fireEvent.pointerMove(board, { clientX: 125, clientY: 125, pointerId: 1 });
    expect(picked()).toBe(2);
    expect(document.querySelector('[data-cell="14"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  test('a drag after a stray tap starts its own word', () => {
    render(<Play day={12} puzzle={1} saved={null} onSave={noop} onFinished={noop} onBack={noop} />);
    const board = document.querySelector<HTMLElement>('.g-search__board')!;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0, toJSON: () => ({}) });
    const at = (cell: number) => ({ clientX: (cell % 6) * 50 + 25, clientY: Math.floor(cell / 6) * 50 + 25, pointerId: 1, button: 0 });
    const pressed = (cell: number) => document.querySelector(`[data-cell="${cell}"]`)?.getAttribute('aria-pressed');
    // A tap on cell 0, left there.
    fireEvent.pointerDown(board, at(0));
    fireEvent.pointerUp(board, at(0));
    expect(pressed(0)).toBe('true');
    // Then a drag from its neighbor, cell 1, on to cell 2.
    fireEvent.pointerDown(board, at(1));
    fireEvent.pointerMove(board, at(2));
    expect(pressed(0)).toBe('false');
    expect(pressed(1)).toBe('true');
    expect(pressed(2)).toBe('true');
    // Dragging back over cell 1 takes cell 2 off again.
    fireEvent.pointerMove(board, at(1));
    expect(pressed(2)).toBe('false');
    expect(pressed(1)).toBe('true');
  });

  test('a tap near a letter corner still picks that letter', () => {
    render(<Play day={12} puzzle={1} saved={null} onSave={noop} onFinished={noop} onBack={noop} />);
    const board = document.querySelector<HTMLElement>('.g-search__board')!;
    board.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0, toJSON: () => ({}) });
    // Cell 7 spans 50 to 100 both ways; press at its lower right corner.
    fireEvent.pointerDown(board, { clientX: 97, clientY: 97, pointerId: 1, button: 0 });
    fireEvent.pointerUp(board, { clientX: 97, clientY: 97, pointerId: 1, button: 0 });
    expect(document.querySelector('[data-cell="7"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  test('a newcomer is told what the starred word is', () => {
    render(<Play day={12} puzzle={1} saved={null} onSave={noop} onFinished={noop} onBack={noop} />);
    expect(screen.getByRole('status').textContent).toBe(START_LINE);
    expect(START_LINE).toContain('★');
  });

  test('plays a whole puzzle, saves each move, and reports once even in StrictMode', () => {
    vi.useFakeTimers();
    try {
      const saves: string[] = [];
      const onFinished = vi.fn();
      render(
        <StrictMode>
          <Play day={12} puzzle={1} saved={null} onSave={(t: string) => saves.push(t)} onFinished={onFinished} onBack={noop} />
        </StrictMode>,
      );
      expect(screen.getByText(first.hint)).toBeTruthy();
      const items = itemsOf(first);

      // A wrong path first: kind message, nothing saved.
      clickPath([0, 1, 2]);
      expect(screen.getByRole('status').textContent).toMatch(/not|trail/i);
      expect(saves.length).toBe(0);

      // A Sniff costs points and is saved.
      fireEvent.click(screen.getByRole('button', { name: /sniff/i }));
      expect(saves.length).toBe(1);

      for (const item of items) clickPath(item.path);
      expect(saves.length).toBeGreaterThan(items.length);
      expect(onFinished).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(2000);
      });
      expect(onFinished).toHaveBeenCalledTimes(1);
      const detail = onFinished.mock.calls[0][0];
      expect(score.read(detail)).not.toBeNull();
      expect(detail.sniffs.length).toBe(1);
      expect(score.points(detail)).toBe(88);
    } finally {
      vi.useRealTimers();
    }
  });

  test('picks up where she left off, including a Sniff', () => {
    const items = itemsOf(first);
    const saved = serialize({ found: [2], sniffs: [1, 2] });
    render(<Play day={12} puzzle={1} saved={saved} onSave={noop} onFinished={noop} onBack={noop} />);
    expect(screen.getAllByLabelText(new RegExp(`Found: ${items[2].label}`)).length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.g-search__cell--sniffed').length).toBe(items[1].path.length);
  });

  test('damaged saved text starts a fresh puzzle without crashing', () => {
    render(<Play day={12} puzzle={1} saved="{{{" onSave={noop} onFinished={noop} onBack={noop} />);
    expect(screen.getAllByText('Treat Trail').length).toBeGreaterThan(0);
  });

  test('a finished save reports straight away', () => {
    const items = itemsOf(first);
    const saved = serialize({ found: items.map((i) => i.index), sniffs: [] });
    const onFinished = vi.fn();
    render(<Play day={12} puzzle={1} saved={saved} onSave={noop} onFinished={onFinished} onBack={noop} />);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  test('the results show the words and the sniff count', () => {
    const items = itemsOf(first);
    render(
      <Result
        day={12}
        puzzle={1}
        band="good"
        detail={{ order: items.map((i) => i.index), sniffs: [1, 2] }}
        footer={<p>footer</p>}
      />,
    );
    expect(screen.getByText(/2 sniffs/)).toBeTruthy();
    expect(screen.getAllByText(/\(sniffed\)/, { selector: 'li' }).length).toBe(2);
    expect(screen.getByText('footer')).toBeTruthy();
  });
});
