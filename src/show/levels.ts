// The Blueberry Show Levels bundled into the app, keyed by day. Files are
// checked by the test suite (src/show/all-show-levels.test.ts), so nothing is
// re-validated here.
import type { ShowLevel } from './types';

/** Where the Level files live, relative to the repo root. */
export const SHOW_LEVELS_FOLDER = 'show-levels';

const bundled = import.meta.glob<unknown>('/show-levels/day-*.json', { eager: true });

function unwrap(module: unknown): ShowLevel {
  const m = module as { default?: ShowLevel } & ShowLevel;
  return m.default ?? m;
}

/** The Levels by day. Pass `levels` to use another list, e.g. in tests. */
export function loadShowLevels(levels?: readonly ShowLevel[]): Map<number, ShowLevel> {
  const list = levels ?? Object.values(bundled).map(unwrap);
  return new Map(list.map((level) => [level.day, level]));
}
