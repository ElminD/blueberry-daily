import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { PROGRESS_STORAGE_KEY, emptyProgress, loadProgress, type Progress, type StorageLike } from '../daily/progress';
import { MOVED_IN_KEY, MOVE_IN_PREFIX, moveIn } from './moveIn';
import { SHARE_LINK } from './share';

function memoryStorage(entries: Record<string, string> = {}): StorageLike {
  const map = new Map(Object.entries(entries));
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => void map.set(key, value) };
}

const played = (days: Record<number, number>): Progress => ({
  ...emptyProgress(),
  greetingSeen: true,
  sudoku: {
    results: Object.fromEntries(
      Object.entries(days).map(([day, elapsedMs]) => [day, { elapsedMs, difficulty: 'easy' as const, completedAt: '2026-12-08T12:00:00.000Z' }]),
    ),
    inProgress: {},
  },
});

/** Runs the real script of the old address's page against some saves, and says where it sends the browser. */
function leaveOldAddress(saves: Record<string, string>, search = ''): string {
  const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync('pages/index.html', 'utf8'))![1]!;
  const storage = { ...memoryStorage(saves), length: Object.keys(saves).length, key: (i: number) => Object.keys(saves)[i] ?? null };
  let sentTo = '';
  const location = { search, replace: (url: string) => void (sentTo = url) };
  new Function('localStorage', 'location', 'navigator', script)(storage, location, {});
  return sentTo;
}

const hashOf = (url: string) => new URL(url).hash;

describe('moving from the old address', () => {
  test('finished Levels, the greeting and outfits arrive, accents and all', () => {
    const wardrobe = '{"blueberry":"tie","note":"crème brûlée 🫐"}';
    const url = leaveOldAddress({ [PROGRESS_STORAGE_KEY]: JSON.stringify(played({ 1: 300_000, 2: 400_000 })), 'blueberry-daily:wardrobe': wardrobe });
    expect(url.startsWith(`${SHARE_LINK}#moved=`)).toBe(true);
    const storage = memoryStorage();
    expect(moveIn(hashOf(url), storage)).toBe(true);
    expect(loadProgress(storage)).toEqual(played({ 1: 300_000, 2: 400_000 }));
    expect(storage.getItem('blueberry-daily:wardrobe')).toBe(wardrobe);
  });

  test('what is already saved here stands', () => {
    const url = leaveOldAddress({ [PROGRESS_STORAGE_KEY]: JSON.stringify(played({ 1: 1, 2: 2 })), 'blueberry-daily:wardrobe': 'old' });
    const storage = memoryStorage({ [PROGRESS_STORAGE_KEY]: JSON.stringify(played({ 2: 222, 3: 333 })), 'blueberry-daily:wardrobe': 'new' });
    moveIn(hashOf(url), storage);
    expect(Object.entries(loadProgress(storage).sudoku.results).map(([day, r]) => [day, r.elapsedMs])).toEqual([['1', 1], ['2', 222], ['3', 333]]);
    expect(storage.getItem('blueberry-daily:wardrobe')).toBe('new');
  });

  test('it happens once per device', () => {
    const hash = hashOf(leaveOldAddress({ [PROGRESS_STORAGE_KEY]: JSON.stringify(played({ 1: 1 })) }));
    const storage = memoryStorage();
    expect(moveIn(hash, storage)).toBe(true);
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(emptyProgress()));
    expect(moveIn(hash, storage)).toBe(false);
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });

  test('a visitor with nothing saved is just sent on, with any ?date kept', () => {
    expect(leaveOldAddress({})).toBe(SHARE_LINK);
    expect(leaveOldAddress({}, '?date=2026-12-06')).toBe(`${SHARE_LINK}?date=2026-12-06`);
  });

  test('rehearsals and other sites on the same address stay behind', () => {
    expect(leaveOldAddress({ 'blueberry-daily:progress-v2:rehearsal': '{}', 'some-other-project': 'x' })).toBe(SHARE_LINK);
  });

  test.each(['', '#top', MOVE_IN_PREFIX, `${MOVE_IN_PREFIX}%%%`, `${MOVE_IN_PREFIX}${btoa('[1,2]')}`])('%j is left alone', (hash) => {
    const storage = memoryStorage();
    expect(moveIn(hash, storage)).toBe(false);
    expect(storage.getItem(MOVED_IN_KEY)).toBeNull();
  });

  test('a year of every Game fits in the address', () => {
    const everyDay = Object.fromEntries(Array.from({ length: 365 }, (_, i) => [i + 1, 300_000]));
    const url = leaveOldAddress({ [PROGRESS_STORAGE_KEY]: JSON.stringify(played(everyDay)) });
    const storage = memoryStorage();
    expect(moveIn(hashOf(url), storage)).toBe(true);
    expect(Object.keys(loadProgress(storage).sudoku.results)).toHaveLength(365);
  });
});
