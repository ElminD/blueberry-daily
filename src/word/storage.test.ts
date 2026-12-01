import { describe, expect, test } from 'vitest';
import { NEW_WORD_STATE, type WordState } from './rules';
import {
  WORD_KEY_PREFIX,
  WORD_PREVIEW_KEY_PREFIX,
  createWordStore,
  restoreWordState,
  serializeWordState,
  type WordStorage,
} from './storage';

const level = { day: 2, answer: 'crane' };

function memoryStorage(): WordStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe('serialize and restore', () => {
  test('round-trips a Level in progress', () => {
    const state: WordState = { guesses: ['slate', 'crisp'], hintPosition: 2 };
    expect(restoreWordState(level, serializeWordState(level, state))).toEqual(state);
    expect(restoreWordState(level, serializeWordState(level, NEW_WORD_STATE))).toEqual(NEW_WORD_STATE);
  });

  test('round-trips a finished Level', () => {
    const won: WordState = { guesses: ['slate', 'crane'], hintPosition: null };
    expect(restoreWordState(level, serializeWordState(level, won))).toEqual(won);
  });

  test('ignores missing, damaged or mismatched records', () => {
    const good = JSON.parse(serializeWordState(level, { guesses: ['slate'], hintPosition: null }));
    const bad = (patch: object) => JSON.stringify({ ...good, ...patch });
    expect(restoreWordState(level, null)).toBeNull();
    expect(restoreWordState(level, '{not json')).toBeNull();
    expect(restoreWordState(level, 'null')).toBeNull();
    expect(restoreWordState(level, bad({ v: 99 }))).toBeNull();
    expect(restoreWordState(level, bad({ day: 3 }))).toBeNull();
    expect(restoreWordState(level, bad({ answer: 'heart' }))).toBeNull();
    expect(restoreWordState(level, bad({ guesses: 'slate' }))).toBeNull();
    expect(restoreWordState(level, bad({ guesses: ['SLATE'] }))).toBeNull();
    expect(restoreWordState(level, bad({ guesses: ['sla'] }))).toBeNull();
    expect(restoreWordState(level, bad({ guesses: Array(7).fill('slate') }))).toBeNull();
    expect(restoreWordState(level, bad({ guesses: ['crane', 'slate'] }))).toBeNull();
    expect(restoreWordState(level, bad({ hint: 5 }))).toBeNull();
    expect(restoreWordState(level, bad({ hint: '1' }))).toBeNull();
    expect(restoreWordState(level, bad({ hint: undefined }))).toBeNull();
  });
});

describe('createWordStore', () => {
  test('saves under a per-day key and loads it back', () => {
    const storage = memoryStorage();
    const store = createWordStore(storage);
    const state: WordState = { guesses: ['slate'], hintPosition: 0 };
    store.save(level, state);
    expect([...storage.data.keys()]).toEqual([`${WORD_KEY_PREFIX}day-2`]);
    expect(store.load(level)).toEqual(state);
    expect(store.load({ day: 3, answer: 'heart' })).toBeNull();
    store.clear(level);
    expect(store.load(level)).toBeNull();
  });

  test('the preview prefix keeps test play apart from real play', () => {
    const storage = memoryStorage();
    createWordStore(storage, WORD_PREVIEW_KEY_PREFIX).save(level, NEW_WORD_STATE);
    expect(createWordStore(storage).load(level)).toBeNull();
  });

  test('works without storage and survives storage that throws', () => {
    const none = createWordStore(null);
    none.save(level, NEW_WORD_STATE);
    expect(none.load(level)).toBeNull();
    const throwing: WordStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    const store = createWordStore(throwing);
    expect(() => store.save(level, NEW_WORD_STATE)).not.toThrow();
    expect(store.load(level)).toBeNull();
    expect(() => store.clear(level)).not.toThrow();
  });
});
