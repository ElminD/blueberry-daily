// Prints questions and choices only (no key), for a cold re-read. Usage: node cold.mjs <firstDay> <lastDay>
import { readFileSync } from 'node:fs';
const days = JSON.parse(readFileSync(new URL('../../../src/games/quick/puzzles.json', import.meta.url), 'utf8'));
const [a, b] = [Number(process.argv[2]), Number(process.argv[3])];
for (let d = a; d <= b; d += 1) days[d - 1].forEach((q, k) => console.log(`D${d}.${k + 1} ${q.q}\n   A ${q.c[0]} | B ${q.c[1]} | C ${q.c[2]} | D ${q.c[3]}`));
