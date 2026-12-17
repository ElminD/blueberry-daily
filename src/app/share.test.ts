import { describe, expect, it, vi } from 'vitest';
import { mapShare, placeEmoji, rareAnswersShare, shareResult, showShare, sudokuShare, wordShare } from './share';

const LINK = 'https://blueberry-daily-production.up.railway.app/';

describe('rareAnswersShare', () => {
  it('shows the total and one square per Prompt by Rarity, with a dark square for a timeout', () => {
    const prompts = [1, 2, 3, 4, null, 1, 4].map((rarity) => ({ rarity: rarity as 1 | 2 | 3 | 4 | null }));
    expect(rareAnswersShare(3, { total: 21, max: 35, prompts })).toBe(
      ['🫐 Blueberry Daily, Day 3 · Rare Answers', 'Dove 21/35 crackers deep 🧀', '🟦🟩🟪🫐⬛🟦🫐', LINK].join('\n'),
    );
  });
});

describe('sudokuShare', () => {
  it('shows the difficulty and the time', () => {
    expect(sudokuShare(1, { difficulty: 'medium', elapsedMs: 754_000 })).toBe(
      ['🫐 Blueberry Daily, Day 1 · Sudoku', '🧩 Medium, solved in 12:34', LINK].join('\n'),
    );
  });

  it('shows hours for a long solve', () => {
    expect(sudokuShare(2, { difficulty: 'hard', elapsedMs: 3_729_000 })).toContain('🧩 Hard, solved in 1:02:09');
  });
});

describe('wordShare', () => {
  it('shows the guesses used and the colored squares, without letters', () => {
    const text = wordShare(4, { answer: 'paws', guesses: [], solved: true, guessesUsed: 0, hintUsed: false });
    expect(text.split('\n')[0]).toBe("🫐 Blueberry Daily, Day 4 · Blueberry's Word");
  });

  it('marks right, elsewhere and absent letters', () => {
    const text = wordShare(2, { answer: 'berry', guesses: ['bread', 'berry'], solved: true, guessesUsed: 2, hintUsed: false });
    expect(text).toBe(["🫐 Blueberry Daily, Day 2 · Blueberry's Word", '2/6', '🟩🟨🟨⬛⬛', '🟩🟩🟩🟩🟩', LINK].join('\n'));
    expect(text).not.toMatch(/berry\n|bread/i);
  });

  it('shows X/6 when not solved and notes the hint', () => {
    const guesses = ['crane', 'crane', 'crane', 'crane', 'crane', 'crane'];
    const text = wordShare(5, { answer: 'mouse', guesses, solved: false, guessesUsed: 6, hintUsed: true });
    const lines = text.split('\n');
    expect(lines[1]).toBe('X/6');
    expect(lines.slice(2, 8)).toEqual(Array(6).fill('⬛⬛⬛⬛🟩'));
    expect(lines[8]).toBe("🐾 Used Blueberry's Hint");
    expect(lines[9]).toBe(LINK);
  });
});

describe('placeEmoji', () => {
  it.each([
    [100, '🎯'],
    [99, '🟩'],
    [80, '🟩'],
    [79, '🟨'],
    [50, '🟨'],
    [49, '🟧'],
    [20, '🟧'],
    [19, '🟥'],
    [1, '🟥'],
    [0, '⬛'],
  ])('%i points is %s', (points, emoji) => {
    expect(placeEmoji(points)).toBe(emoji);
  });
});

describe('mapShare', () => {
  it('shows the total, an emoji row, and points with distance per Place', () => {
    const places = [
      { points: 100, distanceKm: 12.4 },
      { points: 89, distanceKm: 250 },
      { points: 53, distanceKm: 1000.2 },
      { points: 2, distanceKm: 3000 },
      { points: 0, distanceKm: 8123.6 },
    ];
    expect(mapShare(6, { total: 244, max: 500, places })).toBe(
      [
        "🫐 Blueberry Daily, Day 6 · Where's Blueberry?",
        '244/500',
        '🎯🟩🟨🟥⬛',
        '🎯 100 · 12 km',
        '🟩 89 · 250 km',
        '🟨 53 · 1,000 km',
        '🟥 2 · 3,000 km',
        '⬛ 0 · 8,124 km',
        LINK,
      ].join('\n'),
    );
  });
});

describe('showShare', () => {
  // Column by column, top to bottom, as the Show reports them.
  const clues = [true, true, false, true, false, false, true, true, true].map((correct, index) => ({
    column: Math.floor(index / 3),
    row: index % 3,
    correct,
  }));

  it('shows the score, the board grid by rows and a right Final Clue', () => {
    const text = showShare(1, { score: 2400, correctCount: 6, clues, final: { wager: 800, correct: true } });
    expect(text).toBe(
      [
        '🫐 Blueberry Daily, Day 1 · The Blueberry Show',
        '2,400 points',
        'Board 6/9',
        '🟩🟩🟩',
        '🟩⬛🟩',
        '⬛⬛🟩',
        '✅ Final Clue right, +800',
        LINK,
      ].join('\n'),
    );
  });

  it('shows a missed Final Clue with the wager lost', () => {
    const text = showShare(2, { score: 0, correctCount: 6, clues, final: { wager: 1200, correct: false } });
    expect(text).toContain('❌ Final Clue missed, -1,200');
  });
});

describe('shareResult', () => {
  it('copies to the clipboard when it can', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const share = vi.fn();
    expect(await shareResult('hi', { clipboard: { writeText } as unknown as Clipboard, share })).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('hi');
    expect(share).not.toHaveBeenCalled();
  });

  it('opens the share sheet when the clipboard fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareResult('hi', { clipboard: { writeText } as unknown as Clipboard, share })).toBe('shared');
    expect(share).toHaveBeenCalledWith({ text: 'hi' });
  });

  it('opens the share sheet when there is no clipboard', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareResult('hi', { share })).toBe('shared');
  });

  it('fails when neither works', async () => {
    const share = vi.fn().mockRejectedValue(new Error('cancelled'));
    expect(await shareResult('hi', { share })).toBe('failed');
    expect(await shareResult('hi', {})).toBe('failed');
  });
});
