import { describe, expect, test } from 'vitest';
import { game, PUZZLE_COUNT } from './index';
import { puzzleFor, PUZZLES, type Puzzle } from './puzzles';
import { validatePuzzle, validateSet } from './validate';

describe('the puzzle set', () => {
  test('matches the count in index.ts and passes validation', () => {
    expect(PUZZLES).toHaveLength(PUZZLE_COUNT);
    expect(game.puzzles).toBe(PUZZLES.length);
    expect(validateSet(PUZZLES)).toEqual([]);
  });

  test('every puzzle has a wordplay group and at least two notes', () => {
    for (const puzzle of PUZZLES) {
      expect(puzzle.groups.some((g) => g.kind !== 'category')).toBe(true);
      expect(puzzle.why.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('wordplay is varied across the set', () => {
    const kinds = new Set(PUZZLES.flatMap((p) => p.groups.map((g) => g.kind)));
    for (const kind of ['compound', 'hidden', 'sound', 'double', 'letters']) expect(kinds.has(kind as never)).toBe(true);
  });

  test('puzzleFor starts over past the end', () => {
    expect(puzzleFor(1)).toBe(PUZZLES[0]);
    expect(puzzleFor(PUZZLES.length + 1)).toBe(PUZZLES[0]);
    expect(puzzleFor(0)).toBe(PUZZLES[0]);
  });
});

describe('validatePuzzle', () => {
  const base: Puzzle = {
    groups: [
      { label: 'Planets', kind: 'category', tiles: ['Venus', 'Saturn', 'Earth', 'Neptune'] },
      { label: 'Candy bars', kind: 'category', tiles: ['Twix', 'Snickers', 'Milky Way', 'Mars'] },
      { label: 'Shades of blue', kind: 'category', tiles: ['Navy', 'Sky', 'Royal', 'Baby'] },
      { label: '___berry', kind: 'compound', tiles: ['Blue', 'Straw', 'Rasp', 'Goose'] },
    ],
    why: [
      { tile: 'Mars', note: 'A planet too, but the planets are four already.' },
      { tile: 'Blue', note: 'A color, but the blues are four already.' },
    ],
  };

  test('accepts a good puzzle', () => {
    expect(validatePuzzle(base)).toEqual([]);
  });

  test('finds each kind of problem', () => {
    const copy = (change: (p: Puzzle) => void): Puzzle => {
      const p = JSON.parse(JSON.stringify(base)) as Puzzle;
      change(p);
      return p;
    };
    expect(validatePuzzle(copy((p) => (p.groups[1].tiles[0] = 'Venus'))).join()).toMatch(/not all different/);
    expect(validatePuzzle(copy((p) => (p.groups[0].tiles[0] = 'Supercalifragilistic'))).join()).toMatch(/letters/);
    expect(validatePuzzle(copy((p) => (p.groups[0].tiles[0] = 'Planets'))).join()).toMatch(/label word/);
    expect(validatePuzzle(copy((p) => (p.groups[3].kind = 'category'))).join()).toMatch(/wordplay/);
    expect(validatePuzzle(copy((p) => (p.groups[1].label = 'planets'))).join()).toMatch(/share a label/);
    expect(validatePuzzle(copy((p) => (p.why = [p.why[0]]))).join()).toMatch(/at least 2 notes/);
    expect(validatePuzzle(copy((p) => (p.why[0].tile = 'Pluto'))).join()).toMatch(/not a tile/);
    expect(validatePuzzle(copy((p) => (p.groups[0].label = 'Hi'))).join()).toMatch(/label length/);
  });

  test('a theme or a tile used twice in a set is caught', () => {
    expect(validateSet([base, base]).join()).toMatch(/theme "Planets" was used in puzzle 1/);
    const other: Puzzle = JSON.parse(JSON.stringify(base));
    other.groups.forEach((g, i) => (g.label = `Other ${i}`));
    expect(validateSet([base, other]).join()).toMatch(/tile "Venus" was used in puzzle 1/);
  });
});
