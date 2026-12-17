import { describe, expect, it } from 'vitest';
import {
  MAX_ELAPSED_MS,
  backspace,
  check,
  detailOf,
  isFull,
  isSolved,
  layoutOf,
  markSolved,
  newState,
  parse,
  serialize,
  showAnswers,
  stepClue,
  tapCell,
  typeLetter,
  type MiniPuzzle,
  type MiniState,
} from './rules';

const PUZZLE: MiniPuzzle = {
  rows: ['#ram#', 'camel', 'apple', 'pilot', '#den#'],
  across: ['Male sheep', 'Desert animal', 'Orchard fruit', 'Flies a plane', 'Lion home'],
  down: ['Very fast', 'Plenty', 'Cantaloupe', 'Team hat', 'Allow'],
};
const layout = layoutOf(PUZZLE);

function typeWord(state: MiniState, word: string): MiniState {
  return [...word].reduce((s, ch) => typeLetter(layout, s, ch), state);
}

describe('layout', () => {
  it('numbers and orders the entries', () => {
    expect(layout.entries.map((e) => `${e.n}${e.dir}:${e.answer}`)).toEqual([
      '1A:ram', '4A:camel', '6A:apple', '7A:pilot', '8A:den',
      '1D:rapid', '2D:ample', '3D:melon', '4D:cap', '5D:let',
    ]);
    expect(layout.entries[0].clue).toBe('Male sheep');
    expect(layout.entries[5].clue).toBe('Very fast');
  });
});

describe('typing and moving', () => {
  it('starts on the first white square, going across', () => {
    const s = newState(layout);
    expect(s.sel).toBe(1);
    expect(s.dir).toBe('A');
  });

  it('types forward to the next empty square', () => {
    let s = typeWord(newState(layout), 'ra');
    expect(s.cells.slice(0, 5)).toBe('#ra.#');
    expect(s.sel).toBe(3);
    s = typeLetter(layout, s, 'm');
    expect(s.cells.slice(0, 5)).toBe('#ram#');
  });

  it('skips squares that are already filled', () => {
    let s = newState(layout);
    s = tapCell(layout, s, 3);
    s = typeLetter(layout, s, 'm');
    expect(s.sel).toBe(1);
    s = typeLetter(layout, s, 'r');
    expect(s.sel).toBe(2);
  });

  it('backspace clears the square, then steps back', () => {
    let s = typeWord(newState(layout), 'ra');
    expect(s.sel).toBe(3);
    s = backspace(layout, s);
    expect(s.sel).toBe(2);
    expect(s.cells[2]).toBe('.');
    s = typeLetter(layout, s, 'a');
    s = tapCell(layout, s, 2);
    s = backspace(layout, s);
    expect(s.cells[2]).toBe('.');
    expect(s.sel).toBe(2);
  });

  it('after finishing a word goes to the next clue with an empty square', () => {
    let s = typeWord(newState(layout), 'ram');
    expect(s.sel).toBe(5);
    expect(s.dir).toBe('A');
    s = typeWord(s, 'camel');
    expect(s.sel).toBe(10);
  });

  it('typing over a full word moves along it', () => {
    let s = typeWord(newState(layout), 'ram');
    s = tapCell(layout, s, 1);
    expect(s.dir).toBe('A');
    s = typeLetter(layout, s, 'r');
    expect(s.sel).toBe(2);
    s = typeLetter(layout, s, 'a');
    expect(s.sel).toBe(3);
  });

  it('backspace at the start of a word steps back into the clue before', () => {
    let s = typeWord(newState(layout), 'ram');
    expect(s.sel).toBe(5);
    s = backspace(layout, s);
    expect(s.sel).toBe(3);
    expect(s.dir).toBe('A');
    expect(s.cells.slice(0, 5)).toBe('#ra.#');
  });

  it('tapping the selected square switches direction; another square keeps it', () => {
    let s = newState(layout);
    s = tapCell(layout, s, 1);
    expect(s.dir).toBe('D');
    s = tapCell(layout, s, 1);
    expect(s.dir).toBe('A');
    s = tapCell(layout, s, 7);
    expect(s.sel).toBe(7);
    expect(s.dir).toBe('A');
  });

  it('ignores black squares and anything that is not a letter', () => {
    const s = newState(layout);
    expect(tapCell(layout, s, 0)).toBe(s);
    expect(typeLetter(layout, s, '1')).toBe(s);
    expect(typeLetter(layout, s, 'ab')).toBe(s);
  });

  it('steps through the clues and wraps', () => {
    let s = newState(layout);
    s = stepClue(layout, s, 1);
    expect(s.sel).toBe(5);
    s = stepClue(layout, s, -1);
    expect(s.sel).toBe(1);
    s = stepClue(layout, s, -1);
    expect(s.dir).toBe('D');
    expect(s.sel).toBe(9);
  });
});

describe('finishing', () => {
  it('knows when the grid is full and right', () => {
    let s = newState(layout);
    for (const entry of layout.entries.filter((e) => e.dir === 'A')) {
      s = { ...s, sel: entry.cells[0], dir: 'A' };
      s = typeWord(s, entry.answer);
    }
    expect(isFull(s)).toBe(true);
    expect(isSolved(layout, s)).toBe(true);
    expect(markSolved(s).status).toBe('solved');
  });

  it('full but wrong is not solved', () => {
    const wrong = { ...newState(layout), cells: layout.solution.replace('r', 'x') };
    expect(isFull(wrong)).toBe(true);
    expect(isSolved(layout, wrong)).toBe(false);
  });

  it('Check marks wrong letters, counts, and a changed square loses its mark', () => {
    let s = typeWord(newState(layout), 'rx');
    s = check(layout, s);
    expect(s.checks).toBe(1);
    expect(s.wrong[2]).toBe('1');
    expect(s.wrong[1]).toBe('0');
    s = tapCell(layout, s, 2);
    s = typeLetter(layout, s, 'a');
    expect(s.wrong[2]).toBe('0');
  });

  it('Check does nothing on an empty grid', () => {
    const s = newState(layout);
    expect(check(layout, s)).toBe(s);
  });

  it('Show answers fills the grid and ends it', () => {
    const s = showAnswers(layout, newState(layout));
    expect(s.cells).toBe(layout.solution);
    expect(s.status).toBe('shown');
    expect(detailOf({ ...s, elapsed: 75_400 })).toEqual({ seconds: 75, checks: 0, shown: true });
    expect(typeLetter(layout, s, 'q')).toBe(s);
  });
});

describe('saved text', () => {
  const now = 1_700_000_000_000;

  it('round-trips, and the clock keeps running while the app is closed', () => {
    let s = typeWord(newState(layout), 'rx');
    s = check(layout, { ...s, elapsed: 41_000 });
    const text = serialize(s, now);
    const back = parse(layout, text, now + 10 * 60 * 1000)!;
    expect(back.cells).toBe(s.cells);
    expect(back.wrong).toBe(s.wrong);
    expect(back.checks).toBe(1);
    expect(back.sel).toBe(s.sel);
    expect(back.elapsed).toBe(41_000 + 10 * 60 * 1000);
    expect(detailOf(back).seconds).toBe(41 + 600);
  });

  it('adds the real gap, never a negative one, and stops at the longest clock', () => {
    const text = serialize({ ...newState(layout), elapsed: 5_000 }, now);
    expect(parse(layout, text, now + 500)!.elapsed).toBe(5_500);
    expect(parse(layout, text, now - 5000)!.elapsed).toBe(5_000);
    const late = parse(layout, text, now + 30 * 24 * 60 * 60 * 1000)!;
    expect(late.elapsed).toBe(MAX_ELAPSED_MS);
    expect(parse(layout, serialize(late, now), now)).not.toBeNull();
    expect(detailOf(late).seconds).toBe(MAX_ELAPSED_MS / 1000);
  });

  it('does not touch the clock of a finished save', () => {
    const done = showAnswers(layout, { ...newState(layout), elapsed: 9_000 });
    expect(parse(layout, serialize(done, now), now + 1000)!.elapsed).toBe(9_000);
  });

  it('rejects damaged text', () => {
    const good = serialize(newState(layout), now);
    const bad = [
      null, '', 'x', 'mini1|nope', good.replace('mini1', 'mini2'), good + '|1', good.replace('|A|', '|Z|'),
      good.replace('#..', '###'), good.replace(/\|p\|/, '|q|'), good.replace(/\|0\|/, '|-1|'),
    ];
    for (const text of bad) expect(parse(layout, text, now)).toBeNull();
    expect(parse(layout, serialize({ ...newState(layout), status: 'solved' }, now), now)).toBeNull();
  });

  it('rejects a save for a different grid', () => {
    const other = layoutOf({ rows: ['#....', '.....', '.....', '.....', '....#'], across: [], down: [] });
    expect(parse(other, serialize(newState(layout), now), now)).toBeNull();
  });
});
