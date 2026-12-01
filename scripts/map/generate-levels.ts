// Writes "Where's Blueberry?" Daily Levels to levels/map/day-NNN.json.
//
//   npm run map:generate                    adds any missing days up to 120
//   npm run map:generate -- --days 180      adds any missing days up to 180
//   npm run map:generate -- --force         rewrites every day from scratch
//
// Days that already have a file are kept as they are (they may have been played)
// and count as history, so a new day never repeats a city used in the 30 days
// before it. The output depends only on the city list, the existing files and the
// seed, so running it twice changes nothing.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cities from '../../src/map/data/cities.json';
import { generateMapLevels } from '../../src/map/generate';
import { mapLevelFileName } from '../../src/map/levels';
import type { City, MapLevel } from '../../src/map/types';
import { asMapLevel } from '../../src/map/validate';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const folder = join(root, 'levels/map');

const args = process.argv.slice(2);
const force = args.includes('--force');
const daysIndex = args.indexOf('--days');
const lastDay = daysIndex >= 0 ? Number(args[daysIndex + 1]) : 120;
if (!Number.isInteger(lastDay) || lastDay < 1) throw new Error('--days needs a whole number');

const cityList = cities as City[];
mkdirSync(folder, { recursive: true });
const existing: MapLevel[] = force
  ? []
  : readdirSync(folder)
      .filter((name) => /^day-\d{3,}\.json$/.test(name))
      .map((name) => asMapLevel(JSON.parse(readFileSync(join(folder, name), 'utf8')), cityList));
const have = new Set(existing.map((level) => level.day));
const days = Array.from({ length: lastDay }, (_, i) => i + 1).filter((day) => !have.has(day));

const made = generateMapLevels({ cities: cityList, days, history: existing });
for (const level of made) {
  const path = join(folder, mapLevelFileName(level.day));
  asMapLevel(level, cityList);
  writeFileSync(path, JSON.stringify(level, null, 2) + '\n');
}
console.log(`Wrote ${made.length} Level files to levels/map (kept ${existing.length})`);
