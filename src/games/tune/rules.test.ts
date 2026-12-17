import { describe, expect, test } from 'vitest';
import { NEW_STATE, detailOf, guess, notesNow, parse, serialize, skip, statusOf, tryIndex, type TuneState } from './rules';
import { NOTE_COUNTS } from './score';

const ANSWER = 'deck-the-halls';

function play(...steps: string[]): TuneState {
  let state = NEW_STATE;
  for (const step of steps) {
    if (step === 'skip') {
      const next = skip(state);
      if (!next) throw new Error('skip refused');
      state = next;
    } else {
      const out = guess(state, ANSWER, step);
      if (!out.ok) throw new Error(out.reason);
      state = out.state;
    }
  }
  return state;
}

describe('First Notes rules', () => {
  test('starts with one note and grows with each miss or skip', () => {
    expect(NOTE_COUNTS).toEqual([1, 2, 4, 7, 11, 16]);
    expect(notesNow(NEW_STATE)).toBe(1);
    expect(notesNow(play('x-one'))).toBe(2);
    expect(notesNow(play('x-one', 'skip'))).toBe(4);
    expect(notesNow(play('skip', 'skip', 'skip'))).toBe(7);
    expect(notesNow(play('skip', 'skip', 'skip', 'skip'))).toBe(11);
    expect(notesNow(play('skip', 'skip', 'skip', 'skip', 'skip'))).toBe(16);
    expect(tryIndex(play('skip', 'skip', 'skip', 'skip', 'skip'))).toBe(5);
  });

  test('a right guess wins on that try', () => {
    const state = play('x-one', ANSWER);
    expect(statusOf(state)).toBe('won');
    expect(detailOf(state)).toEqual({ marks: 'mw' });
    expect(guess(state, ANSWER, 'x-two')).toEqual({ ok: false, reason: 'over' });
    expect(skip(state)).toBeNull();
  });

  test('six tries without the answer lose, and skipping on the last try ends it', () => {
    const lost = play('a', 'b', 'c', 'd', 'e', 'f');
    expect(statusOf(lost)).toBe('lost');
    expect(detailOf(lost)).toEqual({ marks: 'mmmmmm' });
    const gaveUp = play('a', 'skip', 'b', 'skip', 'c', 'skip');
    expect(statusOf(gaveUp)).toBe('lost');
    expect(detailOf(gaveUp)).toEqual({ marks: 'msmsms' });
    expect(detailOf(NEW_STATE)).toBeNull();
  });

  test('a name she already tried is refused and costs nothing', () => {
    const state = play('x-one');
    expect(guess(state, ANSWER, 'x-one')).toEqual({ ok: false, reason: 'repeat' });
    expect(state.entries).toHaveLength(1);
  });

  test('saves and restores', () => {
    const state = play('x-one', 'skip', 'x-two');
    const text = serialize(state);
    expect(text).toBe('t1:mx-one;s;mx-two');
    expect(parse(text)).toEqual(state);
    expect(parse(serialize(NEW_STATE))).toEqual(NEW_STATE);
    const won = play('skip', ANSWER);
    expect(parse(serialize(won))).toEqual(won);
  });

  test('damaged saves start fresh', () => {
    for (const bad of [
      null,
      '',
      'garbage',
      't2:s',
      't1:x',
      't1:m',
      't1:mUPPER',
      't1:wdeck;s', // a win in the middle
      't1:mone;mone', // the same miss twice
      't1:s;s;s;s;s;s;s', // seven tries
      't1:s;;s',
    ]) {
      expect(parse(bad)).toBeNull();
    }
    expect(parse('t1:mone', (id) => id !== 'one')).toBeNull();
  });
});
