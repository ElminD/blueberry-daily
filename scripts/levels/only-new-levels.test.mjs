// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { checkOnlyNewLevels } from './only-new-levels.mjs';

describe('checkOnlyNewLevels', () => {
  test('passes when every file is an added Level', () => {
    const diff = 'A\tlevels/day-006.json\nA\tlevels/day-007.json\nA\tlevels/day-012.json\n';
    expect(checkOnlyNewLevels(diff)).toEqual([]);
  });

  test('tolerates Windows line endings', () => {
    expect(checkOnlyNewLevels('A\tlevels/day-006.json\r\nA\tlevels/day-007.json\r\n')).toEqual([]);
  });

  test('fails a modified Level', () => {
    const problems = checkOnlyNewLevels('A\tlevels/day-006.json\nM\tlevels/day-002.json\n');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('levels/day-002.json is modified');
  });

  test('fails a deleted Level', () => {
    const problems = checkOnlyNewLevels('D\tlevels/day-001.json\n');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('levels/day-001.json is deleted');
  });

  test('fails a renamed Level', () => {
    const problems = checkOnlyNewLevels('R100\tlevels/day-001.json\n');
    expect(problems[0]).toContain('is renamed');
  });

  test('fails a file outside levels/, even when added', () => {
    const problems = checkOnlyNewLevels('A\tlevels/day-006.json\nA\tdocs/LEVEL-GUIDE.md\n');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('docs/LEVEL-GUIDE.md is outside levels/');
  });

  test('fails a workflow or script change', () => {
    expect(checkOnlyNewLevels('A\t.github/workflows/x.yml\n')).toHaveLength(1);
    expect(checkOnlyNewLevels('M\tscripts/levels/only-new-levels.mjs\n')).toHaveLength(1);
  });

  test.each([
    'levels/day-6.json',
    'levels/day-0006.json',
    'levels/Day-006.json',
    'levels/day-006.json.bak',
    'levels/day-006.JSON',
    'levels/.gitkeep',
    'levels/sub/day-006.json',
    'levels/../src/x.ts',
  ])('fails a badly named added file: %s', (path) => {
    const problems = checkOnlyNewLevels(`A\t${path}\n`);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(path);
  });

  test('fails an empty diff', () => {
    expect(checkOnlyNewLevels('')).toEqual([
      'The pull request has no changed files, so there is nothing to merge.',
    ]);
    expect(checkOnlyNewLevels('\n\n')).toHaveLength(1);
  });

  test('fails a line it cannot read', () => {
    expect(checkOnlyNewLevels('levels/day-006.json\n')[0]).toContain('Could not read');
  });

  test('reports every problem, not just the first', () => {
    const problems = checkOnlyNewLevels(
      'M\tlevels/day-001.json\nD\tlevels/day-002.json\nA\tREADME.md\n',
    );
    expect(problems).toHaveLength(3);
  });
});

describe('command line', () => {
  const script = fileURLToPath(new URL('./only-new-levels.mjs', import.meta.url));

  test('exits 0 for added Levels read from stdin', () => {
    const out = execFileSync(process.execPath, [script], { input: 'A\tlevels/day-006.json\n' });
    expect(out.toString()).toContain('OK');
  });

  test('exits 1 and explains a mixed diff', () => {
    const result = spawnSync(process.execPath, [script], {
      input: 'A\tlevels/day-006.json\nM\tpackage.json\n',
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('package.json is modified');
  });
});
