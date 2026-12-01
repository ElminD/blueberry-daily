import { describe, expect, test } from 'vitest';
import {
  MAX_GUESSES,
  NEW_WORD_STATE,
  bandFor,
  canUseHint,
  letterMarks,
  nextHintPosition,
  resultOf,
  scoreGuess,
  statusOf,
  submitGuess,
  takeHint,
  type Mark,
  type WordState,
} from './rules';

/** Short form for marks: R = right spot, E = elsewhere (wrong spot), - = not in the word. */
function marks(guess: string, answer: string): string {
  const code: Record<Mark, string> = { right: 'R', elsewhere: 'E', absent: '-' };
  return scoreGuess(guess, answer)
    .map((m) => code[m])
    .join('');
}

const knownWords = new Set(['crane', 'eerie', 'babes', 'abbey', 'slate', 'hello', 'heart', 'earth', 'hater', 'other', 'trace', 'lemon', 'melon']);
const isWord = (w: string) => knownWords.has(w);

function play(answer: string, ...guesses: string[]): WordState {
  let state = NEW_WORD_STATE;
  for (const guess of guesses) {
    const outcome = submitGuess(state, answer, guess, () => true);
    if (!outcome.ok) throw new Error(`${guess} rejected: ${outcome.reason}`);
    state = outcome.state;
  }
  return state;
}

describe('scoreGuess', () => {
  test('all right, all absent and all elsewhere', () => {
    expect(marks('crane', 'crane')).toBe('RRRRR');
    expect(marks('pious', 'crane')).toBe('-----');
    expect(marks('earth', 'heart')).toBe('EEEEE');
  });

  test('repeated letters in the guess are only marked as often as the answer has them', () => {
    // ABBEY vs BABES: B(0) elsewhere, A(1) elsewhere, B(2) right, E(3) right, S absent.
    expect(marks('babes', 'abbey')).toBe('EERR-');
    // CRANE vs EERIE: only one E in CRANE, and it is in the right spot at the end.
    expect(marks('eerie', 'crane')).toBe('--E-R');
  });

  test('exact matches take a letter before an earlier wrong-spot copy can', () => {
    // Answer has one L, at position 3; the earlier L must not steal it.
    expect(marks('lolly', 'hello')).toBe('-ERR-');
    expect(marks('llama', 'hello')).toBe('EE---');
    expect(marks('skill', 'hello')).toBe('---RE');
    expect(marks('sells', 'lemon')).toBe('-RE--');
  });

  test('repeated letters in the answer can each be found', () => {
    expect(marks('elbow', 'hello')).toBe('EE-E-');
    expect(marks('lilac', 'hello')).toBe('E-R--');
  });

  test('is case-insensitive', () => {
    expect(marks('CRANE', 'crane')).toBe('RRRRR');
  });

  test('rejects words of different length', () => {
    expect(() => scoreGuess('cat', 'crane')).toThrow();
  });
});

describe('submitGuess', () => {
  test('an accepted guess is added and marked', () => {
    const outcome = submitGuess(NEW_WORD_STATE, 'crane', 'Slate', isWord);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.state.guesses).toEqual(['slate']);
    expect(outcome.marks).toEqual(['absent', 'absent', 'right', 'absent', 'right']);
    expect(outcome.status).toBe('playing');
  });

  test('short and unknown words are turned away without using a guess', () => {
    expect(submitGuess(NEW_WORD_STATE, 'crane', 'cra', isWord)).toEqual({ ok: false, reason: 'too-short' });
    expect(submitGuess(NEW_WORD_STATE, 'crane', 'cranes', isWord)).toEqual({ ok: false, reason: 'too-short' });
    expect(submitGuess(NEW_WORD_STATE, 'crane', 'cr4ne', isWord)).toEqual({ ok: false, reason: 'too-short' });
    expect(submitGuess(NEW_WORD_STATE, 'crane', 'xxxxx', isWord)).toEqual({ ok: false, reason: 'not-a-word' });
  });

  test('the answer is always accepted even if the list lacks it', () => {
    const outcome = submitGuess(NEW_WORD_STATE, 'zzzzz', 'zzzzz', () => false);
    expect(outcome.ok && outcome.status).toBe('won');
  });

  test('wins on an exact match', () => {
    const state = play('crane', 'slate', 'crane');
    expect(statusOf(state, 'crane')).toBe('won');
    expect(submitGuess(state, 'crane', 'heart', isWord)).toEqual({ ok: false, reason: 'game-over' });
  });

  test('loses after six guesses without a match', () => {
    const state = play('crane', 'slate', 'heart', 'earth', 'hater', 'other', 'trace');
    expect(state.guesses).toHaveLength(MAX_GUESSES);
    expect(statusOf(state, 'crane')).toBe('lost');
    expect(submitGuess(state, 'crane', 'crane', isWord)).toEqual({ ok: false, reason: 'game-over' });
  });

  test('a win on the sixth guess is a win', () => {
    const state = play('crane', 'slate', 'heart', 'earth', 'hater', 'other', 'crane');
    expect(statusOf(state, 'crane')).toBe('won');
  });
});

describe('hint', () => {
  test('reveals the first position no guess has placed', () => {
    expect(nextHintPosition(NEW_WORD_STATE, 'crane')).toBe(0);
    // SLATE places A (2) and E (4); C is still unplaced.
    const afterSlate = play('crane', 'slate');
    expect(nextHintPosition(afterSlate, 'crane')).toBe(0);
    // CRISP places C and R; next unplaced is 2.
    const afterCrisp = play('crane', 'crisp');
    expect(nextHintPosition(afterCrisp, 'crane')).toBe(2);
  });

  test('uses no guess and works only once', () => {
    const state = takeHint(play('crane', 'crisp'), 'crane');
    expect(state.hintPosition).toBe(2);
    expect(state.guesses).toHaveLength(1);
    expect(canUseHint(state, 'crane')).toBe(false);
    expect(takeHint(state, 'crane')).toBe(state);
  });

  test('keeps its position after later guesses', () => {
    const hinted = takeHint(NEW_WORD_STATE, 'crane');
    const outcome = submitGuess(hinted, 'crane', 'crisp', () => true);
    expect(outcome.ok && outcome.state.hintPosition).toBe(0);
  });

  test('is unavailable once the Level is over', () => {
    expect(canUseHint(play('crane', 'crane'), 'crane')).toBe(false);
    expect(canUseHint(play('crane', 'slate', 'heart', 'earth', 'hater', 'other', 'trace'), 'crane')).toBe(false);
  });

  test('is unavailable when every position is already placed', () => {
    // Each position placed by some guess, but the word itself not yet guessed.
    const state = play('crane', 'crxxx', 'xxane');
    expect(nextHintPosition(state, 'crane')).toBeNull();
    expect(canUseHint(state, 'crane')).toBe(false);
  });
});

describe('letterMarks', () => {
  test('keeps the best mark seen for each letter', () => {
    // TRACE vs CRANE: C elsewhere; then CRISP puts C right.
    const state = play('crane', 'trace', 'crisp');
    const keys = letterMarks(state, 'crane');
    expect(keys.get('c')).toBe('right');
    expect(keys.get('r')).toBe('right');
    expect(keys.get('t')).toBe('absent');
    expect(keys.get('e')).toBe('right');
    expect(keys.get('z')).toBeUndefined();
  });

  test('a letter marked right is not downgraded by a later absent copy', () => {
    // EERIE vs CRANE: last E right, first two E absent.
    const keys = letterMarks(play('crane', 'eerie'), 'crane');
    expect(keys.get('e')).toBe('right');
  });
});

describe('results and Score Reaction band', () => {
  test('bands', () => {
    expect(bandFor(true, 1, false)).toBe('great');
    expect(bandFor(true, 3, false)).toBe('great');
    expect(bandFor(true, 4, false)).toBe('good');
    expect(bandFor(true, 2, true)).toBe('good');
    expect(bandFor(true, 6, true)).toBe('good');
    expect(bandFor(false, 6, false)).toBe('low');
  });

  test('resultOf is null while playing and describes a finished Level', () => {
    const level = { day: 3, answer: 'crane' };
    expect(resultOf(level, play('crane', 'slate'))).toBeNull();
    expect(resultOf(level, takeHint(play('crane', 'slate', 'crane'), 'crane'))).toEqual({
      day: 3,
      answer: 'crane',
      solved: true,
      guessesUsed: 2,
      hintUsed: false,
      band: 'great',
    });
    const lost = play('crane', 'slate', 'heart', 'earth', 'hater', 'other', 'trace');
    expect(resultOf(level, { ...lost, hintPosition: 0 })).toEqual({
      day: 3,
      answer: 'crane',
      solved: false,
      guessesUsed: 6,
      hintUsed: true,
      band: 'low',
    });
  });
});
