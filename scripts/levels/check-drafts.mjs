// Checks one or more folders of Level JSON files with the project's real validateLevel.
//
// Usage: node scripts/levels/check-drafts.mjs [folder ...]   (default: drafts/levels)
//    or: npm run check:drafts -- [folder ...]
//
// For every day-NNN.json file it prints each problem validateLevel reports, plus a
// mismatch between the file name and the Level's day. Across all files given, it
// also reports a Prompt whose text repeats another Prompt's text (compared the way
// answers are, so case and punctuation do not hide a repeat). Pass levels/ as a
// second folder to check new drafts against the Levels that already exist.
// Exits 1 if anything is wrong, 0 if every file is clean.
//
// It imports the TypeScript validator directly: Node 22.18+ strips the types, and
// the resolve hook below lets the validator's extensionless imports ("./validate")
// find their .ts files. No build step or extra dependency is needed.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

if (!process.features?.typescript || typeof registerHooks !== 'function') {
  console.error(
    `check-drafts needs Node 22.18 or newer (TypeScript type stripping and module.registerHooks); this is Node ${process.versions.node}.`,
  );
  process.exit(2);
}

// Resolve extensionless relative imports inside src/ to their .ts files.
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
const { validateLevel } = await import(pathToFileURL(join(repoRoot, 'src/levels/validate.ts')).href);
const { normalizeAnswer } = await import(pathToFileURL(join(repoRoot, 'src/game/normalize.ts')).href);

const LEVEL_FILE_NAME = /^day-(\d{3})\.json$/;

const folders = process.argv.slice(2);
if (folders.length === 0) folders.push('drafts/levels');

const problems = [];
let fileCount = 0;
/** Normalized Prompt text to where it first appeared, for repeats across files. */
const promptTexts = new Map();

for (const folder of folders) {
  const path = resolve(folder);
  const label = (relative(process.cwd(), path) || '.').replace(/\\/g, '/');
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    problems.push(`${label}: folder does not exist`);
    continue;
  }
  const names = readdirSync(path)
    .filter((name) => name.endsWith('.json'))
    .sort();
  if (names.length === 0) {
    console.log(`${label}: no .json files`);
  }

  for (const name of names) {
    fileCount += 1;
    const where = `${label}/${name}`.replace(/\\/g, '/');
    const nameMatch = LEVEL_FILE_NAME.exec(name);
    if (!nameMatch) {
      problems.push(`${where}: file name should be day-NNN.json, with the day as three digits`);
    }

    let level;
    try {
      level = JSON.parse(readFileSync(join(path, name), 'utf8'));
    } catch (error) {
      problems.push(`${where}: is not valid JSON (${error instanceof Error ? error.message : error})`);
      continue;
    }

    for (const problem of validateLevel(level)) {
      problems.push(`${where}: ${problem}`);
    }

    if (nameMatch && level && typeof level === 'object' && level.day !== Number(nameMatch[1])) {
      problems.push(`${where}: day is ${JSON.stringify(level.day)} but the file name says day ${Number(nameMatch[1])}`);
    }

    const prompts = Array.isArray(level?.prompts) ? level.prompts : [];
    prompts.forEach((prompt, index) => {
      if (typeof prompt?.text !== 'string') return;
      const key = normalizeAnswer(prompt.text);
      const here = `${where} Prompt ${index + 1}`;
      const first = promptTexts.get(key);
      if (first === undefined) {
        promptTexts.set(key, here);
      } else if (!first.startsWith(`${where} `)) {
        // Repeats within one file are already reported by validateLevel.
        problems.push(`${here}: same text as ${first} (${JSON.stringify(prompt.text)})`);
      }
    });
  }
}

for (const problem of problems) console.log(problem);
console.log(
  problems.length === 0
    ? `OK: ${fileCount} Level file${fileCount === 1 ? '' : 's'} checked, no problems.`
    : `FAILED: ${problems.length} problem${problems.length === 1 ? '' : 's'} in ${fileCount} Level file${fileCount === 1 ? '' : 's'}.`,
);
process.exit(problems.length === 0 ? 0 : 1);
