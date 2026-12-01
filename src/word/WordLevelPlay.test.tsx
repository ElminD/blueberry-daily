import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { WordResult, WordState } from './rules';
import { createWordStore, type WordStorage } from './storage';
import { FINISH_DELAY_MS, WordLevelPlay } from './WordLevelPlay';
import { WordResults } from './WordResults';
import WordPreview, { previewDay } from './WordPreview';

const level = { day: 4, answer: 'crane' };
const known = new Set(['crane', 'slate', 'crisp', 'heart', 'earth', 'hater', 'other', 'trace', 'eerie']);
const isWord = (w: string) => known.has(w);

function memoryStorage(): WordStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

function renderPlay(store = createWordStore(memoryStorage())) {
  const onFinished = vi.fn<(result: WordResult, state: WordState) => void>();
  const view = render(<WordLevelPlay level={level} store={store} isWord={isWord} onFinished={onFinished} />);
  return { onFinished, store, view };
}

function key(name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}(,|$)`) }));
}

function typeWord(word: string) {
  for (const letter of word) key(letter.toUpperCase());
}

function guess(word: string) {
  typeWord(word);
  key('Enter');
}

function rowLetters(index: number): string {
  const row = screen.getByRole('group', { name: new RegExp(`^Guess ${index + 1}\\b`) });
  return [...row.querySelectorAll('.word-tile')].map((tile) => tile.textContent ?? '').join('');
}

function message() {
  return screen.getByRole('status').textContent;
}

describe('WordLevelPlay', () => {
  test('shows an empty 6 x 5 grid and a full keyboard', () => {
    renderPlay();
    expect(document.querySelectorAll('.word-tile')).toHaveLength(30);
    expect(screen.getAllByRole('button', { name: /^[A-Z]$/ })).toHaveLength(26);
    expect(screen.getByRole('button', { name: 'Enter' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Backspace' })).toBeTruthy();
    expect(screen.getByText('Day 4')).toBeTruthy();
  });

  test('typing fills the current row, stops at five letters, and Backspace removes one', () => {
    renderPlay();
    typeWord('slatex');
    expect(rowLetters(0)).toBe('SLATE');
    key('Backspace');
    expect(rowLetters(0)).toBe('SLAT');
  });

  test('a physical keyboard works too', () => {
    renderPlay();
    for (const k of ['s', 'L', 'a', 't', 'e', '1']) fireEvent.keyDown(window, { key: k });
    expect(rowLetters(0)).toBe('SLATE');
    fireEvent.keyDown(window, { key: 'Backspace' });
    fireEvent.keyDown(window, { key: 'e' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('group', { name: 'Guess 2, typing' })).toBeTruthy();
    expect(rowLetters(0)).toBe('SLATE');
  });

  test('an unknown word is turned away gently and uses no guess', () => {
    renderPlay();
    guess('xxxxx');
    expect(message()).toBe('Not a word Blueberry knows');
    expect(screen.getByRole('group', { name: 'Guess 1, typing' })).toBeTruthy();
    expect(rowLetters(0)).toBe('XXXXX');
  });

  test('a short word is turned away too', () => {
    renderPlay();
    guess('cra');
    expect(message()).toBe('Five letters, please');
    expect(screen.getByRole('group', { name: 'Guess 1, typing' })).toBeTruthy();
  });

  test('a guess is marked and the keyboard keeps the best mark per letter', () => {
    renderPlay();
    guess('trace');
    const row = screen.getByRole('group', { name: 'Guess 1' });
    const labels = [...row.querySelectorAll('.word-tile')].map((tile) => tile.getAttribute('aria-label'));
    expect(labels).toEqual(['T, not in the word', 'R, right spot', 'A, right spot', 'C, wrong spot', 'E, right spot']);
    expect(screen.getByRole('button', { name: 'C, wrong spot' })).toBeTruthy();
    guess('crisp');
    expect(screen.getByRole('button', { name: 'C, right spot' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'T, not in the word' })).toBeTruthy();
  });

  test('a win is reported after the last row flips', () => {
    const { onFinished } = renderPlay();
    guess('slate');
    guess('crane');
    expect(onFinished).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS));
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0]).toEqual({
      day: 4,
      answer: 'crane',
      solved: true,
      guessesUsed: 2,
      hintUsed: false,
      band: 'great',
    });
    // The keyboard is off once the Level is over.
    expect((screen.getByRole('button', { name: 'Enter' }) as HTMLButtonElement).disabled).toBe(true);
  });

  test('a loss is reported after six guesses', () => {
    const { onFinished } = renderPlay();
    for (const word of ['slate', 'heart', 'earth', 'hater', 'other', 'trace']) guess(word);
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS));
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0]).toMatchObject({ solved: false, guessesUsed: 6, band: 'low' });
  });

  test('Ask Blueberry reveals a letter once, without using a guess', () => {
    const { onFinished } = renderPlay();
    guess('crisp');
    fireEvent.click(screen.getByRole('button', { name: 'Ask Blueberry' }));
    expect(message()).toBe('Blueberry whispers: letter 3 is A');
    const used = screen.getByRole('button', { name: 'Hint used' }) as HTMLButtonElement;
    expect(used.disabled).toBe(true);
    expect(screen.getByRole('img', { name: 'Hint: A' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Guess 2, typing' })).toBeTruthy();
    guess('crane');
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS));
    expect(onFinished.mock.calls[0][0]).toMatchObject({ solved: true, guessesUsed: 2, hintUsed: true, band: 'good' });
  });

  test('the hint button is off once the Level is over', () => {
    renderPlay();
    guess('crane');
    expect((screen.getByRole('button', { name: 'Ask Blueberry' }) as HTMLButtonElement).disabled).toBe(true);
  });

  test('a half-played Level resumes from the store, typed letters not kept', () => {
    const store = createWordStore(memoryStorage());
    const first = renderPlay(store);
    guess('slate');
    fireEvent.click(screen.getByRole('button', { name: 'Ask Blueberry' }));
    typeWord('her');
    first.view.unmount();

    renderPlay(store);
    expect(rowLetters(0)).toBe('SLATE');
    expect(screen.getByRole('group', { name: 'Guess 2, typing' })).toBeTruthy();
    expect(rowLetters(1)).toBe('C');
    expect(screen.getByRole('button', { name: 'Hint used' })).toBeTruthy();
    expect(message()).toBe('Blueberry whispers: letter 1 is C');
  });

  test('opening an already finished Level reports it straight away', () => {
    const store = createWordStore(memoryStorage());
    store.save(level, { guesses: ['slate', 'crane'], hintPosition: null });
    const { onFinished } = renderPlay(store);
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished.mock.calls[0][0]).toMatchObject({ solved: true, guessesUsed: 2 });
  });
});

describe('Blueberry in the Word header', () => {
  function blueberry(name: string) {
    return screen.getByRole('img', { name: `Blueberry, ${name}` });
  }

  test('doubts a rejected word until the letters change, then cheers a win', () => {
    renderPlay();
    expect(blueberry('watching')).toBeTruthy();
    guess('xxxxx');
    expect(blueberry('not convinced')).toBeTruthy();
    key('Backspace');
    expect(blueberry('watching')).toBeTruthy();
    for (let i = 0; i < 4; i++) key('Backspace');
    guess('crane');
    expect(blueberry('happy')).toBeTruthy();
  });

  test('goes wide-eyed on the last row and sad after a loss', () => {
    renderPlay();
    for (const word of ['slate', 'crisp', 'heart', 'earth', 'hater']) guess(word);
    expect(blueberry('wide-eyed')).toBeTruthy();
    guess('other');
    expect(blueberry('sad')).toBeTruthy();
  });
});

describe('WordResults', () => {
  test('shows the word, guesses used, the hint and a Score Reaction', () => {
    render(
      <WordResults
        result={{ day: 4, answer: 'crane', solved: false, guessesUsed: 6, hintUsed: true, band: 'low' }}
        guesses={['slate']}
        footer={<button type="button">Done</button>}
      />,
    );
    expect(screen.getByRole('heading', { name: "Today's word was" })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'The word: CRANE' })).toBeTruthy();
    expect(screen.getByText('Not this time. All 6 guesses used.')).toBeTruthy();
    expect(screen.getByText("Blueberry's hint: used")).toBeTruthy();
    expect(document.querySelector('[data-kind="reaction-low"]')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Guess 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
  });

  test('a quick solve without the hint', () => {
    render(<WordResults result={{ day: 1, answer: 'heart', solved: true, guessesUsed: 3, hintUsed: false, band: 'great' }} />);
    expect(screen.getByRole('heading', { name: 'You found it!' })).toBeTruthy();
    expect(screen.getByText('Solved in 3 of 6 guesses')).toBeTruthy();
    expect(screen.getByText("Blueberry's hint: not needed")).toBeTruthy();
    expect(document.querySelector('[data-kind="reaction-great"]')).toBeTruthy();
  });
});

describe('WordPreview', () => {
  test('previewDay reads ?word=<day>, else today, never before Day 1', () => {
    const before = new Date(2026, 11, 1);
    expect(previewDay('?word=5', before)).toBe(5);
    expect(previewDay('?word', before)).toBe(1);
    expect(previewDay('?word=abc', before)).toBe(1);
    expect(previewDay('?word=0', before)).toBe(1);
    expect(previewDay('?word', new Date(2026, 11, 8, 9))).toBe(3);
  });

  test('plays Day 1 (HEART) through to the results and can start again', () => {
    window.history.replaceState(null, '', '/?word=1');
    render(<WordPreview />);
    guess('heart');
    act(() => void vi.advanceTimersByTime(FINISH_DELAY_MS));
    expect(screen.getByRole('heading', { name: 'You found it!' })).toBeTruthy();
    expect(localStorage.getItem('blueberry-daily:word-preview:day-1')).toContain('heart');
    expect(localStorage.getItem('blueberry-daily:word:day-1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByRole('group', { name: 'Guess 1, typing' })).toBeTruthy();
    window.history.replaceState(null, '', '/');
  });
});
