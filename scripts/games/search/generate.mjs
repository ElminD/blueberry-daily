// Builds the Treat Trail puzzles: node scripts/games/search/generate.mjs
// For each theme in themes.mjs it picks words that, with the Big Treat, add up to exactly 48
// letters, then tiles the 6 wide by 8 tall grid with snaking eight-direction paths:
//   1. the Big Treat goes in first, as a random path that touches two opposite sides;
//   2. the rest is filled by a randomized depth-first search that always starts at the
//      most cramped empty cell, and gives up on a branch as soon as an empty region cannot be
//      cut into pieces of the remaining word lengths.
// A finished tiling is kept only if no two diagonal steps cross, no rude word runs in a
// straight line, and every theme word can be traced in exactly one place.
// Writes src/games/search/puzzles.json. The checks that matter are repeated, with separate
// code, in src/games/search/validate.ts (run by its tests); do not trust this file's own word.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from './themes.mjs';

const COLS = 6;
const ROWS = 8;
const CELLS = COLS * ROWS;

const RUDE = [
  'ASS', 'SEX', 'TIT', 'CUM', 'FAG', 'FUCK', 'SHIT', 'CUNT', 'DICK', 'COCK', 'PISS', 'TITS', 'SLUT',
  'WHORE', 'BITCH', 'RAPE', 'PORN', 'ANUS', 'PENIS', 'NAZI', 'DAMN', 'CRAP', 'DYKE', 'HOMO', 'BUTT',
  'TWAT', 'PUSSY', 'NIGGER', 'NIGGA', 'CHINK', 'SPIC', 'KIKE', 'COON', 'GOOK', 'RETARD', 'TURD',
  'POOP', 'FART', 'NUDE', 'BOOB', 'BONER', 'PUTO', 'PUTA', 'GORE', 'WANK',
];
// The worst ones must not be traceable at all, even as a snake.
const NEVER = [
  'FUCK', 'CUNT', 'SHIT', 'WHORE', 'SLUT', 'COCK', 'DICK', 'PENIS', 'PUSSY', 'BITCH', 'TWAT', 'RAPE',
  'HITLER', 'NIGGER', 'NIGGA', 'NAZI', 'PORN',
];
// These must not be readable with one bend or none (an L or a hook is easy to spot).
const NO_HOOK = [
  'CLIT', 'PISS', 'ANUS', 'ANAL', 'TITS', 'SPIC', 'PUBE', 'BONER', 'SPERM', 'SEMEN', 'COON', 'RETARD',
  'TURD', 'BUTT', 'BOOB', 'CRAP', 'FART', 'PUTO', 'PUTA', 'SMUT', 'HUMP', 'SUCK', 'POOP', 'HOMO',
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const NEIGHBORS = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const list = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) list.push(nr * COLS + nc);
      }
    }
    NEIGHBORS.push(list);
  }
}

/** For a diagonal step a to b: [the top-left cell of the 2x2 block, 0 for "\" or 1 for "/"]. */
function diagonalOf(a, b) {
  const ar = Math.floor(a / COLS);
  const ac = a % COLS;
  const br = Math.floor(b / COLS);
  const bc = b % COLS;
  if (ar === br || ac === bc) return null;
  const top = Math.min(ar, br);
  const left = Math.min(ac, bc);
  return [top * COLS + left, (br - ar) * (bc - ac) > 0 ? 0 : 1];
}

function letters(text) {
  return text.replace(/[^A-Z]/g, '');
}

/** Every subset of the pool of 6 to 8 words (none under 4 letters) that makes the sum. */
function subsetsFor(pool, target) {
  const out = [];
  const n = pool.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let count = 0;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        count++;
        sum += pool[i].length;
      }
    }
    if (count >= 6 && count <= 8 && sum === target) out.push(pool.filter((_, i) => mask & (1 << i)));
  }
  return out;
}

function solve(big, words, seed, nodeLimit) {
  const rand = rng(seed);
  const items = [big, ...words]; // item 0 is the Big Treat
  const lens = items.map((w) => w.length);
  const occ = new Int8Array(CELLS).fill(-1);
  const diag = new Uint8Array(CELLS * 2);
  const paths = new Array(items.length);
  let nodes = 0;

  const stepOk = (a, b) => {
    const d = diagonalOf(a, b);
    return !d || diag[d[0] * 2 + (1 - d[1])] === 0;
  };
  const markStep = (a, b, delta) => {
    const d = diagonalOf(a, b);
    if (d) diag[d[0] * 2 + d[1]] += delta;
  };

  /** Calls found(path) for each random self-avoiding path of `len` cells from `start`; stops when it returns true. */
  function walk(start, len, found) {
    const path = [start];
    occ[start] = 99;
    const rec = () => {
      if (++nodes > nodeLimit) return false;
      if (path.length === len) return found(path);
      const last = path[path.length - 1];
      for (const next of shuffle(NEIGHBORS[last], rand)) {
        if (occ[next] !== -1 || !stepOk(last, next)) continue;
        occ[next] = 99;
        markStep(last, next, 1);
        path.push(next);
        const ok = rec();
        path.pop();
        markStep(last, next, -1);
        occ[next] = -1;
        if (ok || nodes > nodeLimit) return ok;
      }
      return false;
    };
    const ok = rec();
    occ[start] = -1;
    return ok;
  }

  const stamp = (idx, path, on) => {
    for (let i = 0; i < path.length; i++) {
      occ[path[i]] = on ? idx : 99; // 99 is how walk() marks the cells it is still standing on
      if (i) markStep(path[i - 1], path[i], on ? 1 : -1);
    }
  };

  /** Can the empty regions each be cut into whole words from `left` (item indexes), using each once? */
  function regionsFeasible(left) {
    const seen = new Uint8Array(CELLS);
    const sizes = [];
    for (let s = 0; s < CELLS; s++) {
      if (occ[s] !== -1 || seen[s]) continue;
      let size = 0;
      const stack = [s];
      seen[s] = 1;
      while (stack.length) {
        const c = stack.pop();
        size++;
        for (const n of NEIGHBORS[c]) {
          if (occ[n] === -1 && !seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        }
      }
      sizes.push(size);
    }
    sizes.sort((a, b) => a - b);
    const k = left.length;
    const sums = new Int16Array(1 << k);
    for (let m = 1; m < 1 << k; m++) {
      const low = m & -m;
      sums[m] = sums[m ^ low] + lens[left[31 - Math.clz32(low)]];
    }
    const assign = (i, avail) => {
      if (i === sizes.length) return avail === 0;
      for (let sub = avail; sub; sub = (sub - 1) & avail) {
        if (sums[sub] === sizes[i] && assign(i + 1, avail ^ sub)) return true;
      }
      return false;
    };
    return assign(0, (1 << k) - 1);
  }

  function fill(left) {
    if (nodes > nodeLimit) return false;
    if (!left.length) return finish();
    // The empty cell with the fewest empty neighbors is the hardest to cover: start there.
    let best = -1;
    let bestDegree = 99;
    for (let c = 0; c < CELLS; c++) {
      if (occ[c] !== -1) continue;
      let degree = 0;
      for (const n of NEIGHBORS[c]) if (occ[n] === -1) degree++;
      if (degree < bestDegree || (degree === bestDegree && rand() < 0.3)) {
        best = c;
        bestDegree = degree;
      }
    }
    const lengths = shuffle([...new Set(left.map((i) => lens[i]))], rand);
    for (const len of lengths) {
      const idx = left.find((i) => lens[i] === len);
      const rest = left.filter((i) => i !== idx);
      const ok = walk(best, len, (path) => {
        stamp(idx, path, true);
        paths[idx] = path.slice();
        const good = regionsFeasible(rest) && fill(rest);
        stamp(idx, path, false);
        return good;
      });
      if (ok) return true;
      if (nodes > nodeLimit) return false;
    }
    return false;
  }

  function finish() {
    for (let attempt = 0; attempt < 8; attempt++) {
      const oriented = paths.map((p) => (rand() < 0.5 ? p.slice().reverse() : p.slice()));
      const grid = new Array(CELLS);
      oriented.forEach((p, i) => p.forEach((cell, k) => (grid[cell] = items[i][k])));
      if (goodGrid(grid.join(''), items, oriented)) {
        result = { grid: grid.join(''), paths: oriented };
        return true;
      }
    }
    return false;
  }

  let result = null;
  const startCells = shuffle(
    Array.from({ length: CELLS }, (_, c) => c).filter((c) => c % COLS === 0 || c % COLS === COLS - 1 || c < COLS || c >= CELLS - COLS),
    rand,
  );
  const everyone = items.map((_, i) => i).slice(1);
  for (const start of startCells) {
    if (nodes > nodeLimit) break;
    const ok = walk(start, lens[0], (path) => {
      const cols = new Set(path.map((c) => c % COLS));
      const rows = new Set(path.map((c) => Math.floor(c / COLS)));
      const sides = (cols.has(0) && cols.has(COLS - 1)) || (rows.has(0) && rows.has(ROWS - 1));
      if (!sides) return false;
      stamp(0, path, true);
      paths[0] = path.slice();
      const good = regionsFeasible(everyone) && fill(everyone);
      stamp(0, path, false);
      return good;
    });
    if (ok) return result;
  }
  return null;
}

function straightLines(grid) {
  const lines = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const pr = r - dr;
        const pc = c - dc;
        if (pr >= 0 && pr < ROWS && pc >= 0 && pc < COLS) continue; // not the start of a line
        let s = '';
        for (let rr = r, cc = c; rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS; rr += dr, cc += dc) s += grid[rr * COLS + cc];
        if (s.length >= 3) lines.push(s, [...s].reverse().join(''));
      }
    }
  }
  return lines;
}

function goodGrid(grid, items, paths) {
  const lines = straightLines(grid);
  for (const word of RUDE) {
    // A rude word that is part of a theme word itself is the theme's problem, not the layout's.
    if (lines.some((l) => l.includes(word))) return false;
  }
  for (const word of NEVER) if (countTraces(grid, word) > 0) return false;
  for (const word of NO_HOOK) if (hooked(grid, word)) return false;
  for (let i = 0; i < items.length; i++) {
    if (countTraces(grid, items[i]) !== 1) return false;
  }
  return true;
}

/** How many different sets of cells spell the word along a connected path that never reuses a cell. */
function countTraces(grid, word) {
  const found = new Set();
  const used = new Array(CELLS).fill(false);
  const walkFrom = (cell, k, cells) => {
    if (grid[cell] !== word[k]) return;
    used[cell] = true;
    cells.push(cell);
    if (k === word.length - 1) found.add(cells.slice().sort((a, b) => a - b).join(','));
    else for (const n of NEIGHBORS[cell]) if (!used[n]) walkFrom(n, k + 1, cells);
    cells.pop();
    used[cell] = false;
  };
  for (let c = 0; c < CELLS; c++) walkFrom(c, 0, []);
  return found.size;
}

/** Can the word be read along a path that turns at most once? */
function hooked(grid, word) {
  const walkFrom = (cell, k, step, bends, used) => {
    if (grid[cell] !== word[k]) return false;
    if (k === word.length - 1) return true;
    used.add(cell);
    let hit = false;
    for (const n of NEIGHBORS[cell]) {
      if (used.has(n)) continue;
      const turn = step !== null && n - cell !== step ? 1 : 0;
      if (bends + turn > 1) continue;
      if (walkFrom(n, k + 1, n - cell, bends + turn, used)) {
        hit = true;
        break;
      }
    }
    used.delete(cell);
    return hit;
  };
  for (let c = 0; c < CELLS; c++) if (walkFrom(c, 0, null, 0, new Set())) return true;
  return false;
}

function hashOf(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const usedWords = new Set();
const puzzles = [];
let ok = true;
for (const [index, theme] of THEMES.entries()) {
  const big = letters(theme.big);
  const pool = theme.pool.split(/\s+/).filter((w) => !usedWords.has(w));
  const options = shuffle(subsetsFor(pool, CELLS - big.length), rng(hashOf(theme.theme)));
  let made = null;
  for (let o = 0; o < Math.min(options.length, 12) && !made; o++) {
    const words = options[o];
    for (let seed = 1; seed <= 25 && !made; seed++) {
      const solved = solve(big, words, hashOf(theme.theme) + seed * 7919, 60000);
      if (solved) made = { words, ...solved };
    }
  }
  if (!made) {
    console.error(`No layout for "${theme.theme}" (${options.length} word sets tried)`);
    ok = false;
    continue;
  }
  made.words.forEach((w) => usedWords.add(w));
  usedWords.add(big);
  puzzles.push({
    theme: theme.theme,
    hint: theme.hint,
    big: theme.big,
    words: made.words,
    grid: made.grid,
    paths: made.paths,
  });
  console.log(`${String(index + 1).padStart(2)} ${theme.theme}: ${theme.big} + ${made.words.join(' ')}`);
}

if (ok) {
  const target = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'src', 'games', 'search', 'puzzles.json');
  writeFileSync(target, JSON.stringify(puzzles));
  console.log(`Wrote ${puzzles.length} puzzles.`);
} else {
  process.exitCode = 1;
}
