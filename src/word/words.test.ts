import { describe, expect, test } from 'vitest';
import { DAILY_ANSWERS } from './answers';
import { GUESS_WORDS_PACKED } from './guesses';
import { DAILY_WORD_COUNT, guessWords, isGuessWord, loadWordLevels, wordForDay, wordLevelForDay } from './words';

/**
 * Words that must never be a Daily Level answer: rude, violent, sad, medical-grim or awkward
 * for a birthday gift. A safety net for future edits of the pool, not a full list.
 */
const BLOCKLIST = [
  'death', 'dying', 'tumor', 'fatso', 'blood', 'bleed', 'grave', 'skull', 'knife', 'rifle',
  'sword', 'shoot', 'drown', 'choke', 'smash', 'steal', 'drunk', 'booze', 'vomit', 'pukes',
  'virus', 'fever', 'ulcer', 'colon', 'liver', 'cramp', 'sperm', 'penis', 'boobs', 'horny',
  'bitch', 'whore', 'nasty', 'idiot', 'moron', 'crazy', 'obese', 'weird', 'loser', 'widow',
  'mourn', 'grief', 'tears', 'panic', 'angry', 'anger', 'hated', 'enemy', 'demon', 'devil',
  'curse', 'beast', 'witch', 'toxic', 'bride', 'groom', 'diets', 'fatty', 'pulse', 'nurse',
  'spine', 'sicko', 'gross', 'burnt', 'slaps', 'kills', 'tramp', 'hussy', 'lardy', 'harem',
  'booby', 'nazis', 'drugs', 'opium', 'crack', 'pimps',
];

describe('accepted guesses', () => {
  test('are packed five-letter lower-case words, sorted, with no repeats', () => {
    expect(GUESS_WORDS_PACKED.length % 5).toBe(0);
    expect(GUESS_WORDS_PACKED).toMatch(/^[a-z]+$/);
    const list = GUESS_WORDS_PACKED.match(/.{5}/g)!;
    expect(list.length).toBe(guessWords().size);
    expect([...list].sort()).toEqual(list);
    expect(list.length).toBeGreaterThan(8000);
  });

  test('isGuessWord accepts known words in any case and rejects others', () => {
    expect(isGuessWord('crane')).toBe(true);
    expect(isGuessWord('HEART')).toBe(true);
    expect(isGuessWord('xqzvw')).toBe(false);
    expect(isGuessWord('cran')).toBe(false);
    expect(isGuessWord('cranes')).toBe(false);
  });
});

describe('daily answers', () => {
  test('cover at least a year', () => {
    expect(DAILY_ANSWERS.length).toBeGreaterThanOrEqual(365);
    expect(DAILY_WORD_COUNT).toBe(DAILY_ANSWERS.length);
  });

  test('are five letters a-z, unique and all accepted as guesses', () => {
    for (const word of DAILY_ANSWERS) {
      expect(word).toMatch(/^[a-z]{5}$/);
      expect(isGuessWord(word), word).toBe(true);
    }
    expect(new Set(DAILY_ANSWERS).size).toBe(DAILY_ANSWERS.length);
  });

  test('contain no blocked words', () => {
    const blocked = new Set(BLOCKLIST);
    expect(DAILY_ANSWERS.filter((word) => blocked.has(word))).toEqual([]);
  });

  test('are not in alphabetical order', () => {
    expect([...DAILY_ANSWERS].sort()).not.toEqual(DAILY_ANSWERS);
  });

  test('Day 1, the Birthday, is HEART', () => {
    expect(wordForDay(1)).toBe('heart');
  });
});

describe('wordForDay', () => {
  test('follows the list and starts over after the last word', () => {
    expect(wordForDay(2)).toBe(DAILY_ANSWERS[1]);
    expect(wordForDay(DAILY_ANSWERS.length)).toBe(DAILY_ANSWERS[DAILY_ANSWERS.length - 1]);
    expect(wordForDay(DAILY_ANSWERS.length + 1)).toBe(DAILY_ANSWERS[0]);
  });

  test('days before the Birthday use Day 1', () => {
    expect(wordForDay(0)).toBe('heart');
    expect(wordForDay(-4)).toBe('heart');
    expect(wordLevelForDay(-4)).toEqual({ day: 1, answer: 'heart' });
  });

  test('loadWordLevels lists days 1 to n', () => {
    const levels = loadWordLevels(3);
    expect(levels.map((l) => l.day)).toEqual([1, 2, 3]);
    expect(levels[2].answer).toBe(DAILY_ANSWERS[2]);
    expect(loadWordLevels(0)).toEqual([]);
  });
});
