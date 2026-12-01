import { describe, expect, it } from 'vitest';
import { makeLevel } from '../levels/test-level';
import { levelsByDay, loadLevels } from './levels';

describe('loadLevels', () => {
  it('keys an injected list of Levels by day', () => {
    const levels = loadLevels([makeLevel(1), makeLevel(2), makeLevel(3)]);
    expect([...levels.keys()]).toEqual([1, 2, 3]);
    expect(levels.get(2)?.day).toBe(2);
  });

  it('handles an injected empty list', () => {
    expect(loadLevels([]).size).toBe(0);
    expect(levelsByDay([]).size).toBe(0);
  });

  it('loads the bundled Levels without throwing, and keys each by its own day', () => {
    // /levels may hold no Levels yet; the files themselves are validated in all-levels.test.ts.
    const levels = loadLevels();
    for (const [day, level] of levels) expect(level.day).toBe(day);
  });
});
