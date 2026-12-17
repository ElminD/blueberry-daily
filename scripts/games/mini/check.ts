// Prints every problem the validator finds. Run: npx vite-node scripts/games/mini/check.ts
import { PUZZLES } from '../../../src/games/mini/puzzles';
import { layoutOf } from '../../../src/games/mini/rules';
import { validatePuzzle } from '../../../src/games/mini/validate';

PUZZLES.forEach((p, i) => {
  const problems = validatePuzzle(p);
  if (problems.length) console.log(i + 1, p.rows.join('/'), problems.join(' | '));
});
const lens = PUZZLES.flatMap((p) => layoutOf(p).entries.map((e) => e.clue.length));
console.log('puzzles', PUZZLES.length, 'clues', lens.length, 'longest clue', Math.max(...lens));
