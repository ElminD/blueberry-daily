// Lists Quick Ten questions that look like something the Blueberry Show already asks:
// the same answer, or many of the same words in the question. Run after build.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const stop = new Set('the a an of in on is was which what who how to and for by with that it as at from are or be this his her their its'.split(' '));
const toks = (s) => new Set(norm(s).split(' ').filter((w) => w && !stop.has(w)));

const show = [];
const dir = join(root, 'show-levels');
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const day = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  for (const cat of day.categories ?? []) for (const c of cat.clues ?? []) {
    show.push({ f, text: c.text, answer: c.answer, note: c.note ?? '', t: toks(c.text + ' ' + c.answer), a: norm(c.answer) });
  }
}
const days = JSON.parse(readFileSync(join(root, 'src', 'games', 'quick', 'puzzles.json'), 'utf8'));
let hits = 0;
days.forEach((day, d) => day.forEach((q, k) => {
  const ans = q.c[q.a];
  const a = norm(ans);
  const qt = toks(q.q + ' ' + ans);
  for (const s of show) {
    let why = '';
    if (a.length > 3 && s.a === a && [...toks(q.q)].filter((w) => s.t.has(w)).length >= 2) why = 'same answer';
    else {
      let shared = 0;
      for (const w of qt) if (s.t.has(w)) shared += 1;
      if (shared >= 4 && shared / qt.size >= 0.5) why = `words ${shared}/${qt.size}`;
    }
    if (why) { hits += 1; console.log(`day ${d + 1} q${k + 1} [${ans}] ${q.q}\n   ~ ${s.f}: ${s.text} -> ${s.answer} (${why})`); }
  }
}));
console.log(`${hits} possible overlaps`);
