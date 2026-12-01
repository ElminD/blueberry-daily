// Writes the Sudoku Levels: levels/sudoku/day-NNN.json for each day asked for.
// Each day's puzzle comes only from its day number (a seeded generator), so
// running this again gives byte-identical files.
//
// Usage: npm run sudoku:generate [-- <last day> | <first day> <last day>]   (default: days 1 to 120)
//
// It imports the TypeScript engine directly: Node 22.18+ strips the types, and
// the resolve hook below lets the engine's extensionless imports ("./grid")
// find their .ts files, like scripts/levels/check-drafts.mjs does.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.features?.typescript || typeof registerHooks !== 'function') {
  console.error(
    `sudoku:generate needs Node 22.18 or newer (TypeScript type stripping and module.registerHooks); this is Node ${process.versions.node}.`,
  );
  process.exit(2);
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !/\.[cm]?[jt]s$/.test(specifier) &&
      context.parentURL?.endsWith('.ts')
    ) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) {
        return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { generateLevel } = await import(pathToFileURL(join(repoRoot, 'src/sudoku/generate.ts')).href);
const { serializeSudokuLevel, sudokuFileName } = await import(pathToFileURL(join(repoRoot, 'src/sudoku/validate.ts')).href);

const args = process.argv.slice(2).map(Number);
const [first, last] = args.length >= 2 ? args : [1, args[0] ?? 120];
if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 1 || last < first) {
  console.error('Usage: npm run sudoku:generate [-- <last day> | <first day> <last day>]');
  process.exit(2);
}

const folder = join(repoRoot, 'levels', 'sudoku');
mkdirSync(folder, { recursive: true });
const counts = { easy: 0, medium: 0, hard: 0 };
const started = Date.now();
for (let day = first; day <= last; day += 1) {
  const level = generateLevel(day);
  writeFileSync(join(folder, sudokuFileName(day)), serializeSudokuLevel(level));
  counts[level.difficulty] += 1;
}
console.log(
  `Wrote days ${first} to ${last} to levels/sudoku (${counts.easy} easy, ${counts.medium} medium, ${counts.hard} hard) in ${((Date.now() - started) / 1000).toFixed(1)}s.`,
);
