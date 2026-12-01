// Decides whether a pull request is "Levels only": every changed file must be a
// newly added levels/day-NNN.json. The merge-levels workflow uses this to decide
// whether a pull request may merge itself. Anything else waits for a human.
//
// Input is the output of `git diff --name-status --no-renames <base>...<head>`,
// one "<status><TAB><path>" line per changed file. Read from a file argument or
// from standard input. No dependencies.
//
// Usage: git diff --name-status --no-renames origin/main...HEAD | node scripts/levels/only-new-levels.mjs
//
// Exit 0 and prints "OK" when the diff is acceptable. Exit 1 and prints one
// problem per line when it is not (the workflow posts that text as a comment).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LEVEL_PATH = /^levels\/day-\d{3}\.json$/;
const STATUS_NAMES = {
  M: 'modified',
  D: 'deleted',
  R: 'renamed',
  C: 'copied',
  T: 'changed type',
  U: 'unmerged',
};

/** Returns a list of human-readable problems. Empty means the diff is Levels only. */
export function checkOnlyNewLevels(nameStatus) {
  const lines = String(nameStatus)
    .split('\n')
    .map((line) => line.replace(/\r$/, ''))
    .filter((line) => line.trim() !== '');

  if (lines.length === 0) {
    return ['The pull request has no changed files, so there is nothing to merge.'];
  }

  const problems = [];
  for (const line of lines) {
    const match = /^([A-Z])\d*\t(.+)$/.exec(line);
    if (!match) {
      problems.push(`Could not read this diff line: ${JSON.stringify(line)}`);
      continue;
    }
    const [, status, path] = match;
    if (status !== 'A') {
      const name = STATUS_NAMES[status] ?? `status ${status}`;
      problems.push(`${path} is ${name}; only newly added Level files may merge automatically.`);
    } else if (!path.startsWith('levels/')) {
      problems.push(`${path} is outside levels/; only files in levels/ may merge automatically.`);
    } else if (!LEVEL_PATH.test(path)) {
      problems.push(`${path} is not named like levels/day-NNN.json (three digits).`);
    }
  }
  return problems;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const input = readFileSync(process.argv[2] ?? 0, 'utf8');
  const problems = checkOnlyNewLevels(input);
  if (problems.length === 0) {
    console.log('OK: every changed file is a newly added Level file.');
  } else {
    for (const problem of problems) console.log(`- ${problem}`);
    process.exit(1);
  }
}
