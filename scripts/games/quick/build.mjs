// Builds src/games/quick/puzzles.json from the bank files in ./bank (50 questions each, 5 days).
// Line format, one question per line (blank lines and lines starting with # are skipped):
//   subject:level | question | right choice | wrong ; wrong ; wrong | one short extra fact | address ; address
// Level runs 1 (easy) to 5 (hard). The script places the right choice so the four places come out even.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const bankDir = join(here, 'bank');
const out = join(here, '..', '..', '..', 'src', 'games', 'quick', 'puzzles.json');

const files = readdirSync(bankDir).filter((f) => f.endsWith('.txt')).sort();
const questions = [];
for (const file of files) {
  const lines = readFileSync(join(bankDir, file), 'utf8').split(/\r?\n/);
  lines.forEach((line, n) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length !== 6) throw new Error(`${file}:${n + 1} has ${parts.length} fields, want 6`);
    const [tl, q, right, wrongs, f, srcs] = parts;
    const [t, level] = tl.split(':');
    const w = wrongs.split(';').map((x) => x.trim());
    if (w.length !== 3) throw new Error(`${file}:${n + 1} needs three wrong choices`);
    questions.push({ t, l: Number(level), q, right, w, f, s: srcs.split(';').map((x) => x.trim()).filter(Boolean) });
  });
}
if (questions.length % 10 !== 0) throw new Error(`${questions.length} questions is not a whole number of days`);

// A small seeded shuffle so the build is the same every time.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const days = [];
for (let d = 0; d < questions.length / 10; d += 1) {
  const rand = rng(1000 + d * 7919);
  // Each place twice, plus two more that rotate by day, so all 30 days together are exactly even.
  const extra = d % 2 === 0 ? [(d) % 4, (d + 1) % 4] : [(d + 1) % 4, (d + 2) % 4];
  const base = [0, 1, 2, 3, 0, 1, 2, 3, ...extra];
  let places;
  for (let tries = 0; tries < 500; tries += 1) {
    places = [...base];
    for (let i = places.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [places[i], places[j]] = [places[j], places[i]];
    }
    const noRun = places.every((p, i) => i < 2 || !(p === places[i - 1] && p === places[i - 2]));
    const noPair = places.every((p, i) => i < 1 || p !== places[i - 1]) ;
    if (noRun && (noPair || tries > 300)) break;
  }
  const day = [];
  for (let k = 0; k < 10; k += 1) {
    const item = questions[d * 10 + k];
    const w = [...item.w];
    const turn = Math.floor(rand() * 3);
    for (let r = 0; r < turn; r += 1) w.push(w.shift());
    const c = [];
    let wi = 0;
    for (let slot = 0; slot < 4; slot += 1) c.push(slot === places[k] ? item.right : w[wi++]);
    day.push({ t: item.t, l: item.l, q: item.q, c, a: places[k], f: item.f, s: item.s });
  }
  days.push(day);
}
writeFileSync(out, JSON.stringify(days, null, 1) + '\n');
console.log(`wrote ${days.length} days, ${questions.length} questions`);
