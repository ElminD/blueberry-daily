import { describe, expect, test } from 'vitest';
import { firstNotes, frequency, noteName, notesOf, parseToken, pitchedCount } from './melody';

describe('melody notation', () => {
  test('reads pitch names and lengths', () => {
    expect(parseToken('A4:4')).toEqual({ midi: 69, len: 4, tied: false });
    expect(parseToken('C4:2')?.midi).toBe(60);
    expect(parseToken('F#4:1')?.midi).toBe(66);
    expect(parseToken('Bb3:1')?.midi).toBe(58);
    expect(parseToken('r:3')).toEqual({ midi: null, len: 3, tied: false });
    expect(parseToken('H4:4')).toBeNull();
    expect(parseToken('A4')).toBeNull();
  });

  test('a tied note keeps one attack and grows longer', () => {
    const notes = notesOf(['G4:4 G4:4', '+G4:8 A4:8']);
    expect(notes.map((n) => [n.midi, n.start, n.len])).toEqual([
      [67, 0, 4],
      [67, 4, 12],
      [69, 16, 8],
    ]);
  });

  test('rests take time but are not counted as notes', () => {
    const notes = notesOf(['C4:4 r:4 D4:4']);
    expect(pitchedCount(notes)).toBe(2);
    expect(notes[2].start).toBe(8);
    expect(firstNotes(notes, 1).filter((n) => n.midi !== null)).toHaveLength(1);
  });

  test('A above middle C is 440 hertz', () => {
    expect(frequency(69)).toBeCloseTo(440, 5);
    expect(frequency(57)).toBeCloseTo(220, 5);
    expect(noteName(69)).toBe('A4');
  });
});
