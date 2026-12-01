// The "Where's Blueberry?" Levels bundled into the app, keyed by day. The files
// are checked by the test suite (src/map/levels.test.ts), so nothing is
// re-validated here.
import type { MapLevel } from './types';

/** "day-007.json" for day 7. */
export function mapLevelFileName(day: number): string {
  return `day-${String(day).padStart(3, '0')}.json`;
}

/** Eager JSON imports are the object itself, and some setups also expose it as `default`. */
function unwrap(module: unknown): MapLevel {
  const m = module as { default?: MapLevel } & MapLevel;
  return m.default ?? m;
}

const bundled = import.meta.glob<unknown>('/levels/map/day-*.json', { eager: true });

/** The bundled Levels by day. Pass `levels` to use a list instead, e.g. in tests. */
export function loadMapLevels(levels?: readonly MapLevel[]): Map<number, MapLevel> {
  const list = levels ?? Object.values(bundled).map(unwrap);
  return new Map(list.map((level) => [level.day, level]));
}
