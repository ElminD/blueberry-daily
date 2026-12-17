// Melodies as written music: pitch names and lengths, bar by bar. No React, no sound.
//
// A melody is a list of bars. A bar is notes separated by spaces, each one `Pitch:length`:
//   G4:3  F#5:1  Bb4:2  r:2 (a rest)
// Pitches are scientific pitch names (C4 is middle C) in the pitch the music is written in. Lengths are in
// sixteenths of a whole note (a quarter note is 4). The first bar may be a short pickup bar and the last bar
// may stop part way: the puzzle only keeps the notes it needs.
import { NOTE_COUNTS } from './score';

export interface Note {
  /** MIDI number, or null for a rest. */
  midi: number | null;
  /** Where it starts, in sixteenths from the first note or rest. */
  start: number;
  len: number;
}

export interface Meter {
  beats: number;
  unit: number;
}

/** One tune of the set. The puzzle file is generated from checked sources; each puzzle lists them. */
export interface TunePuzzle {
  /** Puzzle number, 1 for the game's first day. */
  n: number;
  id: string;
  title: string;
  /** Other names the tune goes by. Typing or picking one counts. */
  aka: readonly string[];
  /** Written key and meter of the music as printed in the source. */
  key: string;
  meter: Meter;
  /** Quarter notes a minute. */
  bpm: number;
  /** The opening in bars: see the notes above. Starts with the pickup if the music has one. */
  bars: readonly string[];
  /** Year the melody was composed or published, as the sources say. */
  year: number;
  /** What the year means and where it was read. */
  yearNote: string;
  /** Written music the opening was checked against, the one it was read from first. */
  sources: readonly string[];
  /** How the opening was checked, in one line. */
  checked: string;
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const TOKEN = /^(\+?)([A-G])(#|b)?(\d):(\d+)$/;
const REST = /^r:(\d+)$/;

/** Sixteenths in a full bar of this meter. */
export function barLength(meter: Meter): number {
  return (16 * meter.beats) / meter.unit;
}

export interface Token {
  /** MIDI number, or null for a rest. */
  midi: number | null;
  len: number;
  /** Carries on from the note before it (a tie), so it is not played again. */
  tied: boolean;
}

/** Reads one token, or null if it is not one. */
export function parseToken(token: string): Token | null {
  const rest = REST.exec(token);
  if (rest) return { midi: null, len: Number(rest[1]), tied: false };
  const m = TOKEN.exec(token);
  if (!m) return null;
  const accidental = m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0;
  return { midi: 12 * (Number(m[4]) + 1) + STEPS[m[2]] + accidental, len: Number(m[5]), tied: m[1] === '+' };
}

/** The tokens of each bar, or null if any is malformed. */
export function barsOf(bars: readonly string[]): Token[][] | null {
  const out: Token[][] = [];
  for (const bar of bars) {
    const row: Token[] = [];
    for (const word of bar.trim().split(/\s+/)) {
      const parsed = parseToken(word);
      if (!parsed || parsed.len < 1) return null;
      row.push(parsed);
    }
    out.push(row);
  }
  return out;
}

/**
 * All notes and rests in order, with start times. A tied token makes the note before it longer.
 * Throws on a malformed bar: the validator catches that first.
 */
export function notesOf(bars: readonly string[]): Note[] {
  const parsed = barsOf(bars);
  if (!parsed) throw new Error('Malformed melody');
  const notes: Note[] = [];
  let start = 0;
  for (const bar of parsed) {
    for (const token of bar) {
      const before = notes[notes.length - 1];
      if (token.tied && before && before.midi === token.midi) {
        before.len += token.len;
      } else {
        notes.push({ midi: token.midi, start, len: token.len });
      }
      start += token.len;
    }
  }
  return notes;
}

/** How many notes (not rests) a list has. */
export function pitchedCount(notes: readonly Note[]): number {
  return notes.filter((n) => n.midi !== null).length;
}

/** The notes up to and including the `count`-th sounding note, with any rests in between. */
export function firstNotes(notes: readonly Note[], count: number): Note[] {
  const out: Note[] = [];
  let heard = 0;
  for (const note of notes) {
    if (note.midi !== null) {
      if (heard === count) break;
      heard += 1;
    }
    out.push(note);
  }
  return out;
}

/** What to play on try `tryIndex` (0 to 5). */
export function notesForTry(notes: readonly Note[], tryIndex: number): Note[] {
  const count = NOTE_COUNTS[Math.min(Math.max(tryIndex, 0), NOTE_COUNTS.length - 1)];
  return firstNotes(notes, count);
}

export function frequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** "F#4" for a MIDI number. */
export function noteName(midi: number): string {
  return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

/** Seconds per sixteenth for a tempo given in quarter notes a minute. */
export function sixteenthSeconds(bpm: number): number {
  return 60 / bpm / 4;
}
