import { describe, expect, test } from 'vitest';
import { PUZZLE_COUNT, game } from './index';
import { barLength, barsOf, noteName, notesOf, pitchedCount } from './melody';
import { NAMES, OTHER_COUNT, search } from './names';
import { PUZZLES, puzzleFor } from './puzzles';
import { problemsOf, setProblems } from './validate';

describe('the tune set', () => {
  test('every puzzle passes the checks and the set is consistent', () => {
    expect(setProblems(PUZZLES)).toEqual([]);
  });

  test('the written puzzle count matches the puzzles', () => {
    expect(PUZZLE_COUNT).toBe(PUZZLES.length);
  });

  test('the game lists puzzles only once the set is complete', () => {
    expect(game.puzzles === 0 || game.puzzles === PUZZLES.length).toBe(true);
  });

  test('bars add up: every full bar has exactly the length of the meter', () => {
    for (const p of PUZZLES) {
      const bars = barsOf(p.bars);
      expect(bars, p.id).not.toBeNull();
      const full = barLength(p.meter);
      (bars ?? []).forEach((bar, i) => {
        const sum = bar.reduce((s, t) => s + t.len, 0);
        if (i === 0 || i === (bars ?? []).length - 1) expect(sum, `${p.id} bar ${i + 1}`).toBeLessThanOrEqual(full);
        else expect(sum, `${p.id} bar ${i + 1}`).toBe(full);
      });
      expect(pitchedCount(notesOf(p.bars)), p.id).toBeGreaterThanOrEqual(16);
    }
  });

  test('every melody records where it was read and a year before 1930', () => {
    for (const p of PUZZLES) {
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      for (const s of p.sources) expect(s, p.id).toMatch(/^https?:\/\//);
      expect(p.year, p.id).toBeLessThan(1930);
      expect(p.yearNote.length, p.id).toBeGreaterThan(10);
    }
  });

  test('holiday tunes sit on their days', () => {
    expect(puzzleFor(1).id).toBe('deck-the-halls');
    expect(puzzleFor(9).id).toBe('silent-night');
    expect(puzzleFor(16).id).toBe('auld-lang-syne');
  });

  test('the list has the whole set and at least 60 more tunes, and accepts other names', () => {
    expect(OTHER_COUNT).toBeGreaterThanOrEqual(60);
    for (const p of PUZZLES) expect(NAMES.some((n) => n.id === p.id)).toBe(true);
    expect(search('antioch')[0]?.entry.id).toBe('joy-to-the-world');
    expect(search('adeste')[0]?.entry.id).toBe('o-come-all-ye-faithful');
  });

  test('a plain spelling of a set tune is that tune, never a wrong entry in the list', () => {
    expect(search('for elise').map((m) => m.entry.id)).toEqual(['fur-elise']);
    expect(search('cradle song').map((m) => m.entry.id)).toEqual(['brahms-lullaby']);
  });

  test('the US tunes are stored for the carols that have a British tune too', () => {
    const names = (id: string, count: number) =>
      notesOf(PUZZLES.find((p) => p.id === id)?.bars ?? [])
        .filter((n) => n.midi !== null)
        .slice(0, count)
        .map((n) => noteName(n.midi as number))
        .join(' ');
    // Mueller, not Cradle Song: "A-way in a man-ger" falls from the top.
    expect(names('away-in-a-manger', 7)).toBe('D5 D5 C5 B4 B4 A4 G4');
    // St. Louis, not Forest Green: Hymnary's incipit 3 3 3 2 3 5 4 6 2 1 in F.
    expect(names('o-little-town-of-bethlehem', 10)).toBe('A4 A4 A4 G#4 A4 C5 A#4 D4 G4 F4');
  });

  test('Joy to the World holds "King" for a dotted quarter, as the hymnal does, not for most of two bars', () => {
    const joy = notesOf(PUZZLES.find((p) => p.id === 'joy-to-the-world')?.bars ?? []);
    expect(Math.max(...joy.map((n) => n.len))).toBeLessThanOrEqual(12);
  });

  test('the checker catches bad puzzles', () => {
    const good = PUZZLES[0];
    expect(problemsOf({ ...good, bars: ['A4:4 G4:4', 'F#4:4'] }).length).toBeGreaterThan(0);
    expect(problemsOf({ ...good, year: 1960 }).length).toBeGreaterThan(0);
    expect(problemsOf({ ...good, sources: [] }).length).toBeGreaterThan(0);
  });
});
