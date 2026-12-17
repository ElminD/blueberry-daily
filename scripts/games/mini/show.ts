// Prints the numbered entries of fills so clues can be written. Run: npx vite-node scripts/games/mini/show.ts <picked.json>
import { readFileSync } from 'node:fs';
import { layoutOf } from '../../../src/games/mini/rules';

const picked = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { rows: string[] }[];
picked.forEach((p, i) => {
  const layout = layoutOf({ rows: p.rows, across: [], down: [] });
  console.log(`--- ${i + 1}  ${p.rows.join('/')}`);
  for (const dir of ['A', 'D']) {
    console.log((dir === 'A' ? 'ACROSS ' : 'DOWN ') + layout.entries.filter((e) => e.dir === dir).map((e) => `${e.n}:${e.answer.toUpperCase()}`).join('  '));
  }
});
