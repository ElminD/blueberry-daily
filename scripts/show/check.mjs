// Checks a folder of Blueberry Show Level files with the project's real checker
// (src/show/check-show-folder.ts): every file valid, names match days, days run
// from 1 with no gaps, no clue repeated across days.
//
// Usage: node scripts/show/check.mjs [folder]   (default: show-levels)
//    or: npm run check:show -- [folder]
// Exits 1 if anything is wrong. Needs Node 22.18+ (TypeScript type stripping).

import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.features?.typescript || typeof registerHooks !== 'function') {
  console.error(`check:show needs Node 22.18 or newer; this is Node ${process.versions.node}.`);
  process.exit(2);
}

// Let extensionless relative imports inside src/ find their .ts files.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?[jt]s$/.test(specifier) && context.parentURL?.endsWith('.ts')) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
    }
    return nextResolve(specifier, context);
  },
});

const repoRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { checkShowFolder } = await import(pathToFileURL(join(repoRoot, 'src/show/check-show-folder.ts')).href);

const folder = resolve(process.argv[2] ?? join(repoRoot, 'show-levels'));
const { problems, levels } = checkShowFolder(folder);
for (const problem of problems) console.log(problem);
console.log(
  problems.length === 0
    ? `OK: ${levels.length} Blueberry Show Level files checked, no problems.`
    : `FAILED: ${problems.length} problem${problems.length === 1 ? '' : 's'}.`,
);
process.exit(problems.length === 0 ? 0 : 1);
