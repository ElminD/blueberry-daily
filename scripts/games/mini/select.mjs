// Picks 30 fills from the generated pools: few weak fillers, many lively words, no answer twice, a spread of patterns.
// Run: node scripts/games/mini/select.mjs <pool dir> <out.json>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [dir, out] = process.argv.slice(2);
const WEAK = new Set('yes wed the ten sew soy odd eel dye sly elk elm eerie eaves raked glued tulle deers slant lanes oxide urged lance fed lit mob rid rim bet beg hub sat ate ego bid bud cod fin fir fit flu fur gum hen hid hut jet job lay lot mom nor nun pal pin pod pot pub rib rob rod row rub rug saw sum tub tug vet vow won wow aunts undue solos ripen taken takes seed tents tears ideal opens logos units whose those these threw tapes rules ropes roses relay alike moves hoard scalp'.split(' '));
const STRONG = new Set('piano tiger zebra panda lemon grape horse maple ocean beach cloud robin pilot camel apple melon money eagle puppy bread salad pizza candy dance music olive coral dress shoes scarf cocoa toast train field storm river plant tulip prize drama stove house glove snake whale shark sheep goose mouse chair table spoon clock watch phone radio movie smile laugh dream light sweet honey sugar cream cheese pasta tacos steak lunch plate knife fork bowl cup bus car cat dog fox pig hen cow bee ant owl bat rat fish bird bear deer duck frog goat lamb lion wolf swan crab seal moth worm ring bell book game song rain snow wind moon star sun sky sea ice fire farm barn corn oats rose iris daisy lily pine oak elm'.split(' '));
const DISLIKE = new Set('eerie oxide tulle urged lance deers raked glued eaves slant'.split(' '));

const fills = [];
for (const f of readdirSync(dir).filter((x) => x.startsWith('pool2-'))) {
  const pat = f.split('-')[1];
  for (const line of readFileSync(resolve(dir, f), 'utf8').split('\n')) {
    const m = line.match(/^(\S+) (.+)$/);
    if (!m || !/^[a-z#/]+$/.test(m[1])) continue;
    fills.push({ pat, rows: m[1].split('/'), ents: m[2].split(' ') });
  }
}
const seenRows = new Set();
const uniq = fills.filter((x) => { const k = x.rows.join('/'); if (seenRows.has(k)) return false; seenRows.add(k); return true; });
const score = (x) => x.ents.reduce((s, w) => s + (WEAK.has(w) ? -2 : 0) + (STRONG.has(w) ? 2 : 0) + (DISLIKE.has(w) ? -8 : 0), 0) - x.ents.length * 0;
const quota = { PC: 6, PC2: 6, PA: 4, PB: 3, PE: 2, PL: 1, PL2: 1 };
const used = new Set();
const picked = [];
const byScore = [...uniq].sort((a, b) => score(b) - score(a));
for (const x of byScore) {
  if ((quota[x.pat] || 0) <= 0) continue;
  if (x.ents.some((w) => used.has(w))) continue;
  x.ents.forEach((w) => used.add(w));
  quota[x.pat]--;
  picked.push(x);
}
console.log('pool', uniq.length, 'by pattern', JSON.stringify(Object.fromEntries(['PA', 'PB', 'PC', 'PC2', 'PE', 'PL', 'PL2'].map((p) => [p, uniq.filter((x) => x.pat === p).length]))));
picked.forEach((x, i) => console.log(i + 1, x.pat, x.rows.join('/'), score(x), x.ents.join(' ')));
writeFileSync(out, JSON.stringify(picked, null, 1));
