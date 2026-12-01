// The Levels bundled into the app, keyed by day. Files are checked by the test
// suite (src/levels/all-levels.test.ts), so nothing is re-validated here.
import type { Level } from '../levels/types';

/** Builds the day-to-Level map from a list of Levels. */
export function levelsByDay(levels: readonly Level[]): Map<number, Level> {
  return new Map(levels.map((level) => [level.day, level]));
}

/** Eager JSON imports are the object itself, and some setups also expose it as `default`. */
function unwrap(module: unknown): Level {
  const m = module as { default?: Level } & Level;
  return m.default ?? m;
}

const bundledModules = import.meta.glob<unknown>('/levels/day-*.json', { eager: true });

/** The Levels in the /levels folder (none while it is empty). Pass `levels` to inject a list instead, e.g. in tests. */
export function loadLevels(levels?: readonly Level[]): Map<number, Level> {
  return levelsByDay(levels ?? Object.values(bundledModules).map(unwrap));
}
