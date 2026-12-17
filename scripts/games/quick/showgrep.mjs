// node showgrep.mjs "word word" "other" ... prints Show clues (text + answer) containing all words of each query.
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../../../show-levels/', import.meta.url);
const all = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  for (const c of d.categories ?? []) for (const k of c.clues ?? []) all.push(`${f.slice(4, 7)}: ${k.text} -> ${k.answer}`);
}
for (const q of process.argv.slice(2)) {
  const ws = q.toLowerCase().split(' ');
  const hits = all.filter((l) => ws.every((w) => l.toLowerCase().includes(w)));
  console.log(`## ${q}: ${hits.length}`);
  hits.slice(0, 4).forEach((h) => console.log('   ' + h.slice(0, 170)));
}
