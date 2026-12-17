import { describe, expect, test } from 'vitest';
import {
  checkSelection,
  derive,
  detailOf,
  groupOf,
  newState,
  parse,
  remainingTiles,
  serialize,
  shuffleState,
  startingOrder,
  toggleTile,
  type Derived,
  type GroupsState,
} from './rules';
import { readDetail } from './score';

const select = (state: GroupsState, tiles: number[]): GroupsState =>
  tiles.reduce((s, tile) => toggleTile(s, derive(s) as Derived, tile), state);

function guess(state: GroupsState, tiles: number[]) {
  const picked = select({ ...state, selected: [] }, tiles);
  return checkSelection(picked, derive(picked) as Derived);
}

const group = (g: number) => [g * 4, g * 4 + 1, g * 4 + 2, g * 4 + 3];

describe('starting order', () => {
  test('is a full shuffle, the same for the same puzzle, and never a ready-made row', () => {
    for (let puzzle = 1; puzzle <= 60; puzzle++) {
      const order = startingOrder(puzzle);
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i));
      expect(startingOrder(puzzle)).toEqual(order);
      for (let row = 0; row < 16; row += 4) {
        const groups = order.slice(row, row + 4).map(groupOf);
        expect(groups.every((g) => g === groups[0])).toBe(false);
      }
    }
    expect(startingOrder(1)).not.toEqual(startingOrder(2));
  });
});

describe('moves', () => {
  test('toggling picks and drops tiles, at most four', () => {
    let s = newState(1);
    s = select(s, [0, 1, 2, 3, 4]);
    expect(s.selected).toEqual([0, 1, 2, 3]);
    s = select(s, [1]);
    expect(s.selected).toEqual([0, 2, 3]);
  });

  test('a right guess finds the group', () => {
    const outcome = guess(newState(1), group(2));
    expect(outcome.kind).toBe('found');
    const derived = derive(outcome.state) as Derived;
    expect(derived.found).toEqual([2]);
    expect(derived.mistakes).toBe(0);
    expect(remainingTiles(outcome.state, derived)).toHaveLength(12);
  });

  test('three of four is one away, anything else is wrong', () => {
    expect(guess(newState(1), [0, 1, 2, 4]).kind).toBe('one-away');
    expect(guess(newState(1), [0, 1, 4, 8]).kind).toBe('wrong');
    expect(guess(newState(1), [0, 1, 4, 5]).kind).toBe('wrong');
  });

  test('a repeated wrong guess is refused and costs nothing', () => {
    const first = guess(newState(1), [0, 1, 2, 4]);
    expect((derive(first.state) as Derived).mistakes).toBe(1);
    const again = guess(first.state, [4, 2, 1, 0]);
    expect(again.kind).toBe('repeat');
    expect((derive(again.state) as Derived).mistakes).toBe(1);
    expect(again.state.guesses).toHaveLength(1);
  });

  test('fewer than four tiles are not checked', () => {
    const s = select(newState(1), [0, 1]);
    expect(checkSelection(s, derive(s) as Derived).kind).toBe('short');
  });

  test('the last group is found for her after three', () => {
    let s = newState(1);
    for (const g of [0, 1, 2]) s = guess(s, group(g)).state;
    const derived = derive(s) as Derived;
    expect(derived.status).toBe('won');
    expect(derived.found).toEqual([0, 1, 2, 3]);
    expect(derived.rows).toHaveLength(4);
    expect(readDetail(detailOf(derived))).not.toBeNull();
  });

  test('four mistakes lose, and nothing more can be played', () => {
    let s = newState(1);
    for (const tiles of [[0, 1, 2, 4], [0, 1, 4, 8], [0, 4, 8, 12], [1, 5, 9, 13]]) s = guess(s, tiles).state;
    const derived = derive(s) as Derived;
    expect(derived.status).toBe('lost');
    expect(derived.mistakes).toBe(4);
    expect(checkSelection(s, derived).kind).toBe('ignored');
    expect(toggleTile(s, derived, 3)).toBe(s);
    const detail = detailOf(derived);
    expect(readDetail(detail)).toEqual(detail);
  });

  test('a mix of finds and mistakes gives a detail that read accepts', () => {
    let s = newState(3);
    s = guess(s, group(1)).state;
    s = guess(s, [0, 1, 2, 8]).state;
    s = guess(s, group(3)).state;
    s = guess(s, [0, 1, 8, 9]).state;
    s = guess(s, group(0)).state;
    const derived = derive(s) as Derived;
    expect(derived.status).toBe('won');
    expect(derived.mistakes).toBe(2);
    expect(readDetail(detailOf(derived))).toEqual({ solved: true, rows: derived.rows });
  });

  test('found tiles cannot be picked again', () => {
    const s = guess(newState(1), group(0)).state;
    expect(toggleTile(s, derive(s) as Derived, 1)).toBe(s);
  });

  test('shuffling keeps every tile and moves found ones to the front', () => {
    const s = guess(newState(1), group(1)).state;
    const derived = derive(s) as Derived;
    const mixed = shuffleState(s, derived, () => 0.3);
    expect([...mixed.order].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(mixed.order.slice(0, 4).map(groupOf)).toEqual([1, 1, 1, 1]);
  });
});

describe('saved text', () => {
  test('round trips, selection included', () => {
    let s = guess(newState(5), [0, 1, 2, 4]).state;
    s = select(s, [8, 9]);
    expect(parse(serialize(s))).toEqual(s);
  });

  test('damaged or impossible text starts fresh', () => {
    const good = serialize(guess(newState(5), group(0)).state);
    expect(parse(good)).not.toBeNull();
    const bad: Array<string | null> = [
      null,
      '',
      'not json',
      '[]',
      '{"v":2}',
      JSON.stringify({ v: 1, o: [0, 1], g: [], s: [] }),
      JSON.stringify({ v: 1, o: Array(16).fill(0), g: [], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 1, 2]], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 0, 1, 2]], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 1, 2, 16]], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 1, 2, 3], [0, 1, 2, 3]], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 1, 2, 4], [0, 1, 2, 4]], s: [] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [], s: [0, 1, 2, 3, 4] }),
      JSON.stringify({ v: 1, o: Array.from({ length: 16 }, (_, i) => i), g: [[0, 1, 2, 3]], s: [0] }),
    ];
    for (const text of bad) expect(parse(text), String(text)).toBeNull();
  });

  test('a finished save is read back as finished', () => {
    let s = newState(2);
    for (const g of [0, 1, 2]) s = guess(s, group(g)).state;
    const back = parse(serialize(s)) as GroupsState;
    expect((derive(back) as Derived).status).toBe('won');
  });
});
