// Finds fills for a 5x5 pattern over the hand-written word lists.
// Run: node scripts/games/mini/fill.mjs "#...#/...../...../...../#...#" [count] [seed] [avoidFile]
// '#' is a black square, '.' a letter. Prints one fill per line: the 5 rows, then the across and down words.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(resolve(here, f), 'utf8').split(/\s+/).filter(Boolean);
const STOP = new Set(('earl gory hulk hymn inky inns lilt loam lobe lore luau lull lute mace mire mitt mops nape omit onyx pact peck peso pomp pram prim pyre quay quip raze rout rove runt sops spar tact tang teem tern thud toga udon vale veto vial vole waif wart waxy whey wimp zany kelp kiln kilt knob gyro glum fife coax clad clog flax flux fray fowl heir hobo bran beta cedar bonus scoop rhyme otter hash dame doll june hens cats days ways tops toys pens peas pops kids pets nets rats mats hats bats jets vets webs pods rods sons suns tubs').split(' '));
const answers = readFileSync(resolve(here, '../../../src/word/answers.ts'), 'utf8').match(/'[a-z]{5}'/g).map((s) => s.slice(1, -1));
const extra5 = existsSync(resolve(here, 'words5.txt')) ? read('words5.txt') : [];
const BAD5 = new Set(existsSync(resolve(here, 'bad5.txt')) ? read('bad5.txt') : []);
export const lists = {
  3: [...new Set(read('words3.txt'))],
  4: [...new Set(read('words4.txt'))].filter((w) => w.length === 4 && !STOP.has(w)),
  5: [...new Set([...answers, ...extra5])].filter((w) => !BAD5.has(w)),
};

export function slotsOf(pattern) {
  const rows = pattern.split('/');
  const slots = [];
  for (let r = 0; r < 5; r++) {
    let c = 0;
    while (c < 5) {
      if (rows[r][c] === '#') { c++; continue; }
      let e = c;
      while (e < 5 && rows[r][e] !== '#') e++;
      if (e - c >= 3) slots.push({ dir: 'A', cells: Array.from({ length: e - c }, (_, i) => [r, c + i]) });
      c = e;
    }
  }
  for (let c = 0; c < 5; c++) {
    let r = 0;
    while (r < 5) {
      if (rows[r][c] === '#') { r++; continue; }
      let e = r;
      while (e < 5 && rows[e][c] !== '#') e++;
      if (e - r >= 3) slots.push({ dir: 'D', cells: Array.from({ length: e - r }, (_, i) => [r + i, c]) });
      r = e;
    }
  }
  return slots;
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function fills(pattern, count, seed, avoid = new Set(), onFound = null) {
  const slots = slotsOf(pattern);
  const rand = rng(seed);
  const out = [];
  const seen = new Set();
  const base = {};
  for (const k of [3, 4, 5]) base[k] = lists[k].filter((w) => !avoid.has(w));
  for (let attempt = 0; attempt < count * 15 && out.length < count; attempt++) {
    const grid = pattern.split('/').map((r) => [...r].map((ch) => (ch === '#' ? '#' : ch === '.' ? '' : ch)));
    const lists2 = {};
    const keep = 0.7 + rand() * 0.3;
    for (const k of [3, 4, 5]) lists2[k] = base[k].filter(() => rand() < keep).sort(() => rand() - 0.5);
    const joined = {};
    for (const k of [3, 4, 5]) joined[k] = lists2[k].join('\n');
    const placed = new Array(slots.length).fill(false);
    const used = new Set();
    let steps = 0;
    const cands = (s) => {
      const text = s.cells.map(([r, c]) => grid[r][c] || '.').join('');
      if (!text.includes('.')) return base[s.cells.length].includes(text) && !used.has(text) ? [text] : [];
      const re = new RegExp('^' + text + '$', 'gm');
      return (joined[s.cells.length].match(re) || []).filter((w) => !used.has(w));
    };
    const rec = () => {
      if (steps++ > 1500) return false;
      let best = -1, bestC = null;
      for (let i = 0; i < slots.length; i++) {
        if (placed[i]) continue;
        const c = cands(slots[i]);
        if (c.length === 0) return false;
        if (!bestC || c.length < bestC.length) { best = i; bestC = c; }
      }
      if (best < 0) return true;
      const s = slots[best];
      placed[best] = true;
      for (const w of bestC) {
        const set = [];
        s.cells.forEach(([r, c], k) => { if (!grid[r][c]) { grid[r][c] = w[k]; set.push([r, c]); } });
        used.add(w);
        if (rec()) return true;
        used.delete(w);
        for (const [r, c] of set) grid[r][c] = '';
      }
      placed[best] = false;
      return false;
    };
    if (rec()) {
      const key = grid.map((r) => r.join('')).join('/');
      if (!seen.has(key)) { seen.add(key); const rows = grid.map((r) => r.join('')); out.push(rows); if (onFound) onFound(rows); }
    }
  }
  return out;
}

export function entriesOf(pattern, rows) {
  return slotsOf(pattern).map((s) => s.cells.map(([r, c]) => rows[r][c]).join(''));
}

if (process.argv[1] && process.argv[1].endsWith('fill.mjs')) {
  const [pattern, count = '40', seed = '1', avoidFile] = process.argv.slice(2);
  const avoid = new Set(avoidFile && existsSync(avoidFile) ? readFileSync(avoidFile, 'utf8').split(/\s+/).filter(Boolean) : []);
  fills(pattern, Number(count), Number(seed), avoid, (f) => console.log(f.join('/'), entriesOf(pattern, f).join(' ')));
}
