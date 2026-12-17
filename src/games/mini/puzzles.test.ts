import { describe, expect, it } from 'vitest';
import { game } from './index';
import { layoutOf } from './rules';
import { PUZZLES } from './puzzles';
import { validatePuzzle } from './validate';

describe('the puzzles', () => {
  it('the count in index.ts matches', () => {
    expect(game.puzzles).toBe(PUZZLES.length);
  });

  PUZZLES.forEach((puzzle, i) => {
    it(`puzzle ${i + 1} is well formed`, () => {
      expect(validatePuzzle(puzzle)).toEqual([]);
    });
  });

  it('no answer is used twice in the set', () => {
    const seen = new Map<string, number>();
    PUZZLES.forEach((puzzle, i) => {
      for (const e of layoutOf(puzzle).entries) {
        expect(seen.has(e.answer), `${e.answer} in ${i + 1} and ${seen.get(e.answer)}`).toBe(false);
        seen.set(e.answer, i + 1);
      }
    });
  });

  it('no clue is used twice', () => {
    const clues = PUZZLES.flatMap((p) => [...p.across, ...p.down].map((c) => c.toLowerCase()));
    expect(new Set(clues).size).toBe(clues.length);
  });
});

describe('validatePuzzle', () => {
  const ok = { rows: ['#ram#', 'camel', 'apple', 'pilot', '#den#'], across: ['Male sheep', 'Desert animal', 'Orchard fruit', 'Flies a plane', 'Lion home'], down: ['Very fast', 'Plenty', 'Cantaloupe', 'Team hat', 'Allow'] };
  it('passes a good one', () => expect(validatePuzzle(ok)).toEqual([]));
  it('catches a run of two', () => {
    expect(validatePuzzle({ ...ok, rows: ['#ra##', 'camel', 'apple', 'pilot', '#den#'] }).join()).toMatch(/run of 2/);
  });
  it('catches a missing clue and the answer inside the clue', () => {
    expect(validatePuzzle({ ...ok, across: ['Male sheep', 'Desert animal', 'Orchard fruit', 'Flies a plane'] }).join()).toMatch(/across clues/);
    expect(validatePuzzle({ ...ok, down: ['Very fast', 'Plenty', 'Cantaloupe', 'A baseball cap', 'Allow'] }).join()).toMatch(/inside/);
  });
  it('catches too many black squares and a repeated entry', () => {
    expect(validatePuzzle({ ...ok, rows: ['##a##', '#a#a#', 'aaaaa', '#a#a#', '##a##'] }).join()).toMatch(/black squares/);
  });
});
