import { describe, expect, test } from 'vitest';
import { makeLevel } from '../levels/test-level';
import {
  GOOD_BAND_MIN_SHARE,
  GREAT_BAND_MIN_SHARE,
  levelTotal,
  maxLevelPoints,
  maxPromptPoints,
  pointsFor,
  scoreBand,
} from './score';

describe('pointsFor', () => {
  test.each([
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 5],
  ] as const)('Rarity %i scores %i', (rarity, points) => {
    expect(pointsFor({ rarity })).toBe(points);
  });
});

describe('maxPromptPoints and maxLevelPoints', () => {
  test('a Prompt scores at most its rarest answer', () => {
    const prompt = makeLevel().prompts[0]!;
    expect(maxPromptPoints(prompt)).toBe(5);
    prompt.answerBank = prompt.answerBank.filter((entry) => entry.rarity < 4);
    expect(maxPromptPoints(prompt)).toBe(3);
  });

  test('a Level scores at most the sum of its Prompts', () => {
    const level = makeLevel();
    expect(maxLevelPoints(level)).toBe(35);
    level.prompts[0]!.answerBank = level.prompts[0]!.answerBank.filter((entry) => entry.rarity < 3);
    expect(maxLevelPoints(level)).toBe(32);
  });

  test('an empty Answer Bank or Level scores 0', () => {
    expect(maxPromptPoints({ category: 'animals', text: 'x', answerBank: [] })).toBe(0);
    expect(maxLevelPoints({ day: 1, prompts: [] })).toBe(0);
  });
});

describe('levelTotal', () => {
  test('adds the points of every outcome', () => {
    expect(levelTotal([{ points: 5 }, { points: 0 }, { points: 2 }])).toBe(7);
    expect(levelTotal([])).toBe(0);
  });
});

describe('scoreBand', () => {
  test('the thresholds are ordered fractions', () => {
    expect(0 < GOOD_BAND_MIN_SHARE && GOOD_BAND_MIN_SHARE < GREAT_BAND_MIN_SHARE).toBe(true);
    expect(GREAT_BAND_MIN_SHARE <= 1).toBe(true);
  });

  test.each([
    [0, 'low'],
    [6, 'low'],
    [6.99, 'low'],
    [7, 'good'], // exactly 35%
    [12, 'good'],
    [12.99, 'good'],
    [13, 'great'], // exactly 65%
    [20, 'great'],
  ] as const)('%d of 20 is %s', (total, band) => {
    expect(scoreBand(total, 20)).toBe(band);
  });

  test.each([
    [12, 'low'],
    [13, 'good'],
    [22, 'good'],
    [23, 'great'],
    [35, 'great'],
  ] as const)('%i of the usual 35 is %s', (total, band) => {
    expect(scoreBand(total, 35)).toBe(band);
  });

  test('a Level with nothing to score is low', () => {
    expect(scoreBand(0, 0)).toBe('low');
  });
});
