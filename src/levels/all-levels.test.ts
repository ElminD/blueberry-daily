// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { checkLevelFolder } from './check-level-folder';

const LEVELS_FOLDER = fileURLToPath(new URL('../../levels', import.meta.url));

// The gate for generated Levels: every file in levels/ must pass before it merges.
test('every Level file in levels/ is valid and the days run from 1 with no gaps', () => {
  expect(checkLevelFolder(LEVELS_FOLDER)).toEqual([]);
});
