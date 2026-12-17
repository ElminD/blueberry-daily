// Picks the biggest set of fills that share no answer, favoring lively words. Run: node pack.mjs <dir> <dir2> <out.json> [want]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [out, ...dirs] = process.argv.slice(2);
const WEAK = new Set('yes wed the ten sew soy odd eel dye sly elk elm eerie eaves raked glued tulle deers slant lanes oxide urged lance fed lit mob rid rim bet beg hub sat ate ego bid bud cod fin fir fit flu fur gum hen hid hut jet job lay lot mom nor nun pal pin pod pot pub rib rob rod row rub rug saw sum tub tug vet vow won wow aunts undue solos ripen taken takes seed tents tears ideal opens logos units whose those these threw tapes rules ropes roses relay alike moves hoard scalp tinge touts reams snag merit opted'.split(' '));
const STRONG = new Set('piano tiger zebra panda lemon grape horse maple ocean beach cloud robin pilot camel apple melon money eagle puppy bread salad pizza candy dance music olive coral dress shoes scarf cocoa toast train field storm river plant tulip prize drama stove house glove snake whale shark sheep goose mouse chair table spoon clock watch phone radio movie smile laugh dream light sweet honey sugar cream cheese pasta tacos steak lunch plate knife fork bowl cup bus car cat dog fox pig hen cow bee ant owl bat rat fish bird bear deer duck frog goat lamb lion wolf swan crab seal moth worm ring bell book game song rain snow wind moon star sun sky sea ice fire farm barn corn oats rose iris daisy lily pine oak'.split(' '));
const NOGO = new Set('knoll undue solos mush manor tinge larva scant waned slew urged ladle eerie knelt tilts tract slaps probe dazed pints sash heals silks reeds stash isle forum untie asset tofu slab'.split(' '));
const seen = new Set();
const fills = [];
for (const dir of dirs) for (const f of readdirSync(dir).filter((x) => x.startsWith('pool2-'))) {
  const pat = f.split('-')[1];
  for (const line of readFileSync(resolve(dir, f), 'utf8').split('\n')) {
    const m = line.match(/^(\S+) (.+)$/);
    if (!m || !/^[a-z#/]+$/.test(m[1]) || seen.has(m[1])) continue;
    seen.add(m[1]);
    const ents = m[2].split(' ');
    if (ents.some((w) => NOGO.has(w))) continue;
    const sc = ents.reduce((s, w) => s + (WEAK.has(w) ? -2 : 0) + (STRONG.has(w) ? 2 : 0), 0);
    fills.push({ pat, rows: m[1].split('/'), ents, sc });
  }
}
console.log('fills', fills.length);
const max = { PC: 10, PC2: 12, PA: 10, PB: 8, PE: 5, PL: 4, PL2: 4, PV: 6, PV2: 6 };
let best = [];
let bestScore = -1e9;
for (let t = 0; t < 20000; t++) {
  const order = fills.map((f) => ({ f, k: f.sc + Math.random() * 14 })).sort((a, b) => b.k - a.k);
  const used = new Set();
  const cnt = {};
  const pick = [];
  for (const { f } of order) {
    if ((cnt[f.pat] || 0) >= max[f.pat]) continue;
    if (f.ents.some((w) => used.has(w))) continue;
    f.ents.forEach((w) => used.add(w));
    cnt[f.pat] = (cnt[f.pat] || 0) + 1;
    pick.push(f);
  }
  const s = pick.length * 100 + pick.reduce((a, f) => a + f.sc, 0);
  if (s > bestScore) { bestScore = s; best = pick; }
}
console.log('picked', best.length);
best.forEach((x, i) => console.log(i + 1, x.pat, x.rows.join('/'), x.sc, x.ents.join(' ')));
writeFileSync(out, JSON.stringify(best, null, 1));
