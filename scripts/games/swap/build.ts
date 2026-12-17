// Builds src/games/swap/puzzles.ts. Run with:  npx vite-node scripts/games/swap/build.ts
//
// 1. Finds lattices of six different common words (words from the vetted answer list) by sampling.
// 2. Keeps those whose letters make no other arrangement of common words (searched exhaustively).
// 3. Picks 30 that share no word, leaning toward friendly words, and scrambles each so that the
//    exact fewest swaps (repeated letters included) is 10.
import { writeFileSync } from 'node:fs';
import { DAILY_ANSWERS } from '../../../src/word/answers';
import { GUESS_WORDS_PACKED } from '../../../src/word/guesses';
import { CELLS, LINES, minSwaps, wordsOf } from '../../../src/games/swap/rules';
import { MORE_COMMON, allLattices, mirrorClues, validatePuzzle } from '../../../src/games/swap/validate';

const COUNT = 30;
const SEED = 20261217;

// Words that read oddly in a gift game, even though they are common.
const SKIP = new Set(['smell', 'swamp', 'snore', 'nudge', 'bless', 'blush', 'guess', 'alert', 'siren', 'adopt', 'vinyl']);
// Words that are friendly: food, animals, the home, the Midwest.
const FRIENDLY = new Set(
  (
    'cocoa bagel pecan scone salsa pizza snack cider honey taffy fudge maple berry olive lemon candy cream toast ' +
    'icing sugar spice melon onion peach grape bacon pasta salad bread juice sauce thyme basil koala otter bunny ' +
    'tiger panda kitty moose zebra llama robin goose whale camel eagle quail puppy horse sheep chick rodeo ranch ' +
    'cabin patio porch cozy quilt plush apron daisy tulip lilac cedar birch music piano disco dance party movie ' +
    'happy merry jolly lucky funny giddy magic sunny sweet smile charm cheer angel prize'
  ).split(' '),
);

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = rng(SEED);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
function shuffle<T>(list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const common = [...new Set(DAILY_ANSWERS)];
// The final uniqueness check also counts everyday words that are not on the answer list.
const wider = [...new Set([...common, ...MORE_COMMON])];
const usable = common.filter((w) => !SKIP.has(w));

const byCrossing = new Map<string, string[]>();
for (const w of usable) {
  const key = w[0] + w[2] + w[4];
  byCrossing.set(key, [...(byCrossing.get(key) ?? []), w]);
}

function gridFrom(rows: string[], cols: string[]): string {
  return CELLS.map(([r, c]) => (r % 2 === 0 ? rows[r / 2][c] : cols[c / 2][r])).join('');
}

// 1. Sample lattices.
const found = new Map<string, string>();
for (let n = 0; n < 40000 && found.size < 4000; n++) {
  const r0 = pick(usable);
  const r2 = pick(usable);
  for (const r4 of usable) {
    const lists = [0, 2, 4].map((j) => byCrossing.get(r0[j] + r2[j] + r4[j]));
    if (lists.some((l) => !l)) continue;
    for (const c0 of lists[0]!) {
      for (const c1 of lists[1]!) {
        for (const c2 of lists[2]!) {
          const six = [r0, r2, r4, c0, c1, c2];
          if (new Set(six).size !== 6) continue;
          const grid = gridFrom([r0, r2, r4], [c0, c1, c2]);
          found.set(grid, six.join(' '));
        }
      }
    }
  }
}
console.log(`sampled ${found.size} lattices of six different common words`);

// 2. Unique ones.
interface Candidate {
  solution: string;
  words: string[];
  friendly: number;
  search: { candidateWords: number; pairs: number; triples: number; solutions: number };
}
const unique: Candidate[] = [];
let checked = 0;
for (const grid of shuffle([...found.keys()])) {
  if (unique.length >= 400) break;
  checked++;
  const rep = allLattices(grid, common);
  const problems = rep.grids.filter((g) => g !== grid && g !== transposeOf(grid));
  if (problems.length > 0) continue;
  const words = wordsOf(grid);
  unique.push({
    solution: grid,
    words,
    friendly: words.filter((w) => FRIENDLY.has(w)).length,
    search: { candidateWords: rep.candidateWords, pairs: rep.pairs, triples: rep.triples, solutions: rep.grids.length },
  });
}
function transposeOf(grid: string): string {
  const idx = new Map(CELLS.map(([r, c], i) => [r * 5 + c, i]));
  return CELLS.map(([r, c]) => grid[idx.get(c * 5 + r)!]).join('');
}
console.log(`${unique.length} unique of ${checked} checked`);

// 3. Choose 30 with no shared words, friendliest first.
let chosen: Candidate[] = [];
for (let attempt = 0; attempt < 200 && chosen.length < COUNT; attempt++) {
  const order = shuffle(unique).sort((a, b) => b.friendly - a.friendly + (random() - 0.5) * 1.5);
  const used = new Set<string>();
  const picked: Candidate[] = [];
  for (const cand of order) {
    if (cand.words.some((w) => used.has(w))) continue;
    cand.words.forEach((w) => used.add(w));
    picked.push(cand);
    if (picked.length === COUNT) break;
  }
  if (picked.length > chosen.length) chosen = picked;
}
if (chosen.length < COUNT) throw new Error(`only ${chosen.length} disjoint puzzles`);

// 3b. Swap out any pick whose letters make other common words once MORE_COMMON is counted. Done
// after the choice, so the other picks stay put. A replacement is held to more: every other
// arrangement in the full ENABLE list (every five-letter word, common or not) must use at least
// three words outside the common list. Those that use exactly three are printed to read by hand.
const enable: string[] = [];
for (let i = 0; i < GUESS_WORDS_PACKED.length; i += 5) enable.push(GUESS_WORDS_PACKED.slice(i, i + 5));
function uniqueWithin(cand: Candidate, words: readonly string[]): boolean {
  const mirror = transposeOf(cand.solution);
  return allLattices(cand.solution, words).grids.every((g) => g === cand.solution || g === mirror);
}
const widerSet = new Set(wider);
function farFromCommon(cand: Candidate): boolean {
  const mirror = transposeOf(cand.solution);
  const others = allLattices(cand.solution, enable).grids.filter((g) => g !== cand.solution && g !== mirror);
  const rare = (g: string) => wordsOf(g).filter((w) => !widerSet.has(w)).length;
  if (others.some((g) => rare(g) < 3)) return false;
  for (const g of others) if (rare(g) === 3) console.log(`  to read: ${wordsOf(g).join(' ')}`);
  return true;
}
chosen = chosen.slice();
for (let n = 0; n < chosen.length; n++) {
  if (uniqueWithin(chosen[n], wider)) continue;
  const used = new Set(chosen.filter((_, k) => k !== n).flatMap((c) => c.words));
  const next = unique.find(
    (cand) => !chosen.includes(cand) && !cand.words.some((w) => used.has(w)) && farFromCommon(cand),
  );
  if (!next) throw new Error(`no replacement for ${chosen[n].words.join(' ')}`);
  console.log(`replaced ${chosen[n].words.join(' ')} with ${next.words.join(' ')}`);
  chosen[n] = next;
}

// 4. Scramble: tiles on cycles, c cycles over 10 + c tiles, so the plan needs 10 swaps.
function scramble(solution: string, cycles: number): string | null {
  const tiles = 10 + cycles;
  if (tiles > 21 || cycles < 1) return null;
  const chosenTiles = shuffle(Array.from({ length: 21 }, (_, i) => i)).slice(0, tiles);
  // Random cycle lengths, each at least 2, adding up to `tiles`.
  const lengths = new Array<number>(cycles).fill(2);
  for (let extra = tiles - 2 * cycles; extra > 0; extra--) lengths[Math.floor(random() * cycles)]++;
  const letters = [...solution];
  let at = 0;
  for (const len of lengths) {
    const group = chosenTiles.slice(at, at + len);
    at += len;
    for (let k = 0; k < len; k++) letters[group[k]] = solution[group[(k + 1) % len]];
  }
  return letters.join('');
}

const puzzles = chosen.map((cand, n) => {
  const cycles = Math.min(10, 5 + Math.floor((n * 6) / COUNT)); // early puzzles keep more tiles in place
  for (let tries = 0; tries < 5000; tries++) {
    const start = scramble(cand.solution, cycles);
    if (!start) continue;
    if (minSwaps(start, cand.solution) !== 10) continue;
    const startWords = wordsOf(start);
    if (startWords.some((w, i) => w === cand.words[i])) continue;
    // A tile that starts right must show which way round the grid goes (see mirrorClues).
    if (mirrorClues({ solution: cand.solution, start }).length === 0) continue;
    return { solution: cand.solution, start, words: cand.words, cycles, search: cand.search };
  }
  throw new Error(`could not scramble puzzle ${n + 1}`);
});

const lines = puzzles.map((p, n) => {
  const problems = validatePuzzle(p, wider);
  if (problems.length > 0) throw new Error(`puzzle ${n + 1}: ${problems.join('; ')}`);
  const locked = [...p.start].filter((ch, i) => ch === p.solution[i]).length;
  return `  // ${n + 1}: ${p.words.join(' ')} (${locked} tiles start right)\n  { solution: '${p.solution}', start: '${p.start}' },`;
});

writeFileSync(
  new URL('../../../src/games/swap/puzzles.ts', import.meta.url),
  `// Generated by scripts/games/swap/build.ts. Do not edit by hand.\n` +
    `// Puzzle 1 is for Day 12. Each needs exactly 10 swaps, and its letters make no other\n` +
    `// arrangement into six common words (apart from the grid turned on its diagonal, which\n` +
    `// only the intended one counts: a tile that starts right always rules the mirror out).\n` +
    `import type { Puzzle } from './validate';\n\n` +
    `export const PUZZLES: readonly Puzzle[] = [\n${lines.join('\n')}\n];\n\n` +
    `/** The puzzle for a number from 1; past the last one the set starts over. */\n` +
    `export function puzzleFor(number: number): Puzzle {\n` +
    `  const n = Number.isFinite(number) ? Math.max(1, Math.floor(number)) : 1;\n` +
    `  return PUZZLES[(n - 1) % PUZZLES.length];\n}\n`,
);
const maxTriples = Math.max(...puzzles.map((p) => p.search.triples));
console.log(`wrote ${puzzles.length} puzzles; largest search had ${maxTriples} across-word trios`);
console.log(puzzles.map((p, n) => `${n + 1}: ${p.words.join(' ')} c=${p.cycles}`).join('\n'));
console.log('LINES', LINES.length);
