// Builds candidate fills for the 30 puzzles around chosen middle words, picking the best-scoring fill
// that reuses no answer. Writes plan-result.json. The fills are looked over by hand afterwards.
// Run: node scripts/games/mini/gen.mjs <out.json>
import { writeFileSync } from 'node:fs';
import { fills, entriesOf, lists } from './fill.mjs';

const PATTERNS = {
  PA: ['#...#', '.....', '.....', '.....', '#...#'],
  PB: ['#....', '.....', '.....', '.....', '....#'],
  PE: ['....#', '.....', '.....', '.....', '#....'],
  PC: ['...##', '.....', '.....', '.....', '##...'],
  PC2: ['##...', '.....', '.....', '.....', '...##'],
  PL: ['#...#', '.....', '.....', '.....', '.....'],
  PL2: ['.....', '.....', '.....', '.....', '#...#'],
};
const STARS = 'pizza tiger puppy piano maple bread beach robin salad cloud shoes ocean train panda zebra lemon grape horse toast field dress tulip cocoa scarf music candy prize olive coral drama'.split(' ');
const ORDER = ['PC', 'PC2', 'PA', 'PC', 'PC2', 'PA', 'PB', 'PE', 'PL', 'PL2'];
const WEAK = new Set('yes wed the ten sew soy odd eel dye sly elk elm eerie eaves raked glued tulle deers slant lanes oxide urged lance fed lit mob rid rim bet beg hub sat ate ego bid bud cod fin fir fit flu fur gum hen hid hut jet job lay lot mom nor nun pal pin pod pot pub rib rob rod row rub rug saw sum tub tug vet vow won wow'.split(' '));
const MORE = new Set('aunts bonus audio truly hours undue throw threw solos olive slaps ripen arise aside media press lakes sneak moves relay alike alive taken solid polar'.split(' '));

const [out] = process.argv.slice(2);
for (const w of STARS) if (!lists[5].includes(w)) lists[5].push(w);
const used = new Set(STARS);
const result = [];
STARS.forEach((star, n) => {
  let picked = null;
  for (let t = 0; t < ORDER.length && !picked; t++) {
    const name = ORDER[(n + t) % ORDER.length];
    const rows = PATTERNS[name].map((r, i) => (i === 2 ? star : r));
    const avoid = new Set([...used].filter((w) => w !== star));
    const found = fills(rows.join('/'), 12, 100 + n * 7 + t, avoid);
    const scored = found.map((f) => {
      const ents = entriesOf(rows.join('/'), f);
      const bad = ents.filter((w) => WEAK.has(w)).length;
      return { f, ents, bad };
    });
    scored.sort((a, b) => a.bad - b.bad);
    if (scored.length) picked = { name, ...scored[0], alts: scored.slice(1, 4).map((x) => x.f.join('/')) };
  }
  if (!picked) { console.log(n + 1, star, 'NO FILL'); return; }
  picked.ents.forEach((w) => used.add(w));
  result.push({ n: n + 1, star, pattern: picked.name, rows: picked.f, ents: picked.ents, alts: picked.alts });
  console.log(n + 1, picked.name, picked.f.join('/'), picked.ents.join(' '));
  writeFileSync(out, JSON.stringify(result, null, 1));
});
