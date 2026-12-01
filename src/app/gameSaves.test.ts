import { describe, expect, it } from 'vitest';
import { loadMapLevels } from '../map/levels';
import { loadShowLevels } from '../show/levels';
import { SHOW_STORAGE_KEY } from '../show/storage';
import {
  MAP_LAST_DAY,
  SHOW_LAST_DAY,
  gameSaveKeysToReset,
  hasMapLevel,
  hasSave,
  hasShowLevel,
  hasWordLevel,
  mapSaveKey,
  showSaveKey,
  wordSaveKey,
} from './gameSaves';
import { REHEARSAL_KEY_SUFFIX, rehearsalStorage } from './storage';
import { FakeStorage } from '../daily/test-helpers';

describe('which days have a Level', () => {
  it('matches the bundled Where\'s Blueberry? and Blueberry Show Levels exactly', () => {
    const mapDays = [...loadMapLevels().keys()].sort((a, b) => a - b);
    expect(mapDays).toEqual(Array.from({ length: MAP_LAST_DAY }, (_, i) => i + 1));
    const showDays = [...loadShowLevels().keys()].sort((a, b) => a - b);
    expect(showDays).toEqual(Array.from({ length: SHOW_LAST_DAY }, (_, i) => i + 1));
    expect([0, 1, MAP_LAST_DAY, MAP_LAST_DAY + 1].map(hasMapLevel)).toEqual([false, true, true, false]);
    expect([0, 1, SHOW_LAST_DAY, SHOW_LAST_DAY + 1].map(hasShowLevel)).toEqual([false, true, true, false]);
  });

  it('never runs out of words', () => {
    expect([0, 1, 500, 5000].map(hasWordLevel)).toEqual([false, true, true, true]);
  });
});

describe('save keys', () => {
  it('are one per day and Game', () => {
    expect(wordSaveKey(5)).toBe('blueberry-daily:word:day-5');
    expect(mapSaveKey(5)).toBe('blueberry-daily:map:in-progress:day-5');
    expect(showSaveKey(5)).toBe(`${SHOW_STORAGE_KEY}:day-5`);
  });

  it('get the rehearsal suffix through rehearsal storage, so a rehearsal never touches real saves', () => {
    const real = new FakeStorage();
    const rehearsal = rehearsalStorage(real)!;
    rehearsal.setItem(wordSaveKey(2), 'x');
    expect([...real.data.keys()]).toEqual([wordSaveKey(2) + REHEARSAL_KEY_SUFFIX]);
    expect(hasSave(rehearsal, wordSaveKey(2))).toBe(true);
    expect(hasSave(real, wordSaveKey(2))).toBe(false);
    rehearsal.removeItem!(wordSaveKey(2));
    expect(real.data.size).toBe(0);
  });

  it('count an empty or unreadable save as none', () => {
    const storage = new FakeStorage();
    storage.setItem('k', '');
    expect(hasSave(storage, 'k')).toBe(false);
    expect(hasSave(null, 'k')).toBe(false);
    const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => {} };
    expect(hasSave(throwing, 'k')).toBe(false);
  });
});

describe('?reset', () => {
  const keys = [
    'blueberry-daily:progress-v2',
    'blueberry-daily:progress-v2:rehearsal',
    wordSaveKey(1),
    wordSaveKey(2) + REHEARSAL_KEY_SUFFIX,
    mapSaveKey(3),
    mapSaveKey(3) + REHEARSAL_KEY_SUFFIX,
    showSaveKey(4),
    showSaveKey(4) + REHEARSAL_KEY_SUFFIX,
    'blueberry-daily:word-preview:day-1',
    'blueberry-daily:map:in-progress:preview',
    'blueberry-daily:map:in-progress',
    SHOW_STORAGE_KEY,
    'something-else',
  ];

  it('clears only the real per-day saves in real mode', () => {
    expect(gameSaveKeysToReset(keys, false)).toEqual([wordSaveKey(1), mapSaveKey(3), showSaveKey(4)]);
  });

  it('clears only the rehearsal per-day saves in a rehearsal', () => {
    expect(gameSaveKeysToReset(keys, true)).toEqual([
      wordSaveKey(2) + REHEARSAL_KEY_SUFFIX,
      mapSaveKey(3) + REHEARSAL_KEY_SUFFIX,
      showSaveKey(4) + REHEARSAL_KEY_SUFFIX,
    ]);
  });
});
