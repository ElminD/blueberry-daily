// Checks a Treat Trail puzzle and the whole set. Written on its own, apart from the generator in
// scripts/games/search/, so a mistake in one is not repeated in the other: it re-derives everything
// from the grid, the words and the stored paths.
import type { SearchPuzzle } from './rules';

const W = 6;
const H = 8;

const RUDE = [
  'ASS', 'SEX', 'TIT', 'CUM', 'FAG', 'FUCK', 'SHIT', 'CUNT', 'DICK', 'COCK', 'PISS', 'SLUT', 'WHORE',
  'BITCH', 'RAPE', 'PORN', 'ANUS', 'PENIS', 'NAZI', 'DAMN', 'CRAP', 'DYKE', 'HOMO', 'BUTT', 'TWAT',
  'PUSSY', 'NIGGER', 'NIGGA', 'CHINK', 'SPIC', 'KIKE', 'COON', 'GOOK', 'RETARD', 'TURD', 'POOP', 'FART',
  'NUDE', 'BOOB', 'BONER', 'PUTO', 'PUTA', 'GORE', 'WANK',
];

/** The worst words may not be traceable at all, even as a winding snake. */
const NEVER = [
  'FUCK', 'CUNT', 'SHIT', 'WHORE', 'SLUT', 'COCK', 'DICK', 'PENIS', 'PUSSY', 'BITCH', 'TWAT', 'RAPE',
  'HITLER', 'NIGGER', 'NIGGA', 'NAZI', 'PORN',
];

/** These may not be readable along a path with one turn or none: an L or a hook catches the eye. */
const NO_HOOK = [
  'CLIT', 'PISS', 'ANUS', 'ANAL', 'TITS', 'SPIC', 'PUBE', 'BONER', 'SPERM', 'SEMEN', 'COON', 'RETARD',
  'TURD', 'BUTT', 'BOOB', 'CRAP', 'FART', 'PUTO', 'PUTA', 'SMUT', 'HUMP', 'SUCK', 'POOP', 'HOMO',
];

/** Whether the word reads along a path that changes direction at most once. */
export function readsWithOneTurn(grid: string, word: string): boolean {
  const go = (cell: number, k: number, step: number | null, turns: number, used: number[]): boolean => {
    if (grid[cell] !== word[k]) return false;
    if (k === word.length - 1) return true;
    const r = Math.floor(cell / W);
    const c = cell % W;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || rr >= H || cc < 0 || cc >= W) continue;
        const to = rr * W + cc;
        const dir = dr * 10 + dc;
        const t = turns + (step !== null && dir !== step ? 1 : 0);
        if (t > 1 || used.includes(to)) continue;
        if (go(to, k + 1, dir, t, [...used, to])) return true;
      }
    }
    return false;
  };
  for (let c = 0; c < W * H; c++) if (go(c, 0, null, 0, [c])) return true;
  return false;
}

const squeeze = (s: string) => s.replace(/[^A-Z]/g, '');

/** Every way to read the grid in a straight line, in all eight directions. */
function straightReadings(grid: string): string[] {
  const out: string[] = [];
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          let text = '';
          let rr = r;
          let cc = c;
          while (rr >= 0 && rr < H && cc >= 0 && cc < W) {
            text += grid[rr * W + cc];
            rr += dr;
            cc += dc;
          }
          out.push(text);
        }
      }
    }
  }
  return out;
}

/** The sets of cells (as sorted keys) along which the word can be traced without reusing a cell. */
export function tracesOf(grid: string, word: string): string[] {
  const keys = new Set<string>();
  const stack: { cells: number[]; used: Set<number> }[] = [];
  for (let c = 0; c < W * H; c++) if (grid[c] === word[0]) stack.push({ cells: [c], used: new Set([c]) });
  while (stack.length) {
    const { cells, used } = stack.pop()!;
    if (cells.length === word.length) {
      keys.add([...cells].sort((a, b) => a - b).join('-'));
      continue;
    }
    const at = cells[cells.length - 1];
    const r = Math.floor(at / W);
    const c = at % W;
    for (let rr = r - 1; rr <= r + 1; rr++) {
      for (let cc = c - 1; cc <= c + 1; cc++) {
        if (rr < 0 || rr >= H || cc < 0 || cc >= W) continue;
        const to = rr * W + cc;
        if (used.has(to) || grid[to] !== word[cells.length]) continue;
        stack.push({ cells: [...cells, to], used: new Set([...used, to]) });
      }
    }
  }
  return [...keys];
}

/** Problems with one puzzle; an empty list means it is sound. */
export function problemsWith(p: SearchPuzzle): string[] {
  const bad: string[] = [];
  const say = (text: string) => bad.push(`${p.theme}: ${text}`);
  if (typeof p.theme !== 'string' || !p.theme) return ['a puzzle has no theme'];
  if (typeof p.hint !== 'string' || p.hint.length < 8) say('hint is missing');
  if (typeof p.grid !== 'string' || !/^[A-Z]{48}$/.test(p.grid)) return [...bad, `${p.theme}: grid is not 48 capital letters`];
  if (!Array.isArray(p.words) || p.words.length < 6 || p.words.length > 8) return [...bad, `${p.theme}: needs 6 to 8 words`];
  const names = [p.big, ...p.words];
  const texts = names.map(squeeze);
  if (names.some((n, i) => (i ? !/^[A-Z]+$/.test(n) : !/^[A-Z]+( [A-Z]+)*$/.test(n)))) say('words must be capital letters');
  if (texts.some((t, i) => t.length < (i ? 3 : 6))) say('a word is too short');
  if (new Set(texts).size !== texts.length) say('a word is used twice');
  if (texts.reduce((n, t) => n + t.length, 0) !== 48) say('the letters do not add up to 48');
  if (!Array.isArray(p.paths) || p.paths.length !== names.length) return [...bad, `${p.theme}: needs one path per word`];

  const owner = new Array<number>(48).fill(-1);
  const edges = new Set<string>();
  p.paths.forEach((path, i) => {
    if (!Array.isArray(path) || path.length !== texts[i].length) {
      say(`path ${i} is the wrong length`);
      return;
    }
    path.forEach((cell, k) => {
      if (!Number.isInteger(cell) || cell < 0 || cell >= 48) return say(`path ${i} leaves the board`);
      if (owner[cell] !== -1) say(`cell ${cell} is used twice`);
      owner[cell] = i;
      if (p.grid[cell] !== texts[i][k]) say(`path ${i} does not spell ${texts[i]}`);
      if (k) {
        const prev = path[k - 1];
        const dr = Math.abs(Math.floor(cell / W) - Math.floor(prev / W));
        const dc = Math.abs((cell % W) - (prev % W));
        if (Math.max(dr, dc) !== 1) say(`path ${i} is broken at step ${k}`);
        if (dr === 1 && dc === 1) edges.add(`${Math.min(prev, cell)}>${Math.max(prev, cell)}`);
      }
    });
  });
  if (owner.some((o) => o === -1)) say('a cell is not used');

  // Two diagonal steps that cross in the same little square would draw an X.
  for (const edge of edges) {
    const [a, b] = edge.split('>').map(Number);
    const other = [a + (b - a === W + 1 ? 1 : -1), b + (b - a === W + 1 ? -1 : 1)].sort((x, y) => x - y);
    if (edges.has(`${other[0]}>${other[1]}`)) say(`diagonals cross near cell ${a}`);
  }

  // The Big Treat touches two opposite sides.
  const big = p.paths[0] ?? [];
  const sideCols = new Set(big.map((c) => c % W));
  const sideRows = new Set(big.map((c) => Math.floor(c / W)));
  if (!((sideCols.has(0) && sideCols.has(W - 1)) || (sideRows.has(0) && sideRows.has(H - 1)))) {
    say('the Big Treat does not touch two opposite sides');
  }

  // Each word can be traced in exactly one place, and that place is the stored one.
  texts.forEach((t, i) => {
    const traces = tracesOf(p.grid, t);
    const stored = [...(p.paths[i] ?? [])].sort((a, b) => a - b).join('-');
    if (traces.length !== 1 || traces[0] !== stored) say(`${t} can be traced ${traces.length} ways`);
  });

  const lines = straightReadings(p.grid);
  for (const rude of RUDE) if (lines.some((l) => l.includes(rude))) say(`a straight line spells ${rude}`);
  for (const rude of NEVER) if (tracesOf(p.grid, rude).length) say(`${rude} can be traced`);
  for (const rude of NO_HOOK) if (readsWithOneTurn(p.grid, rude)) say(`${rude} reads with one turn`);

  // The hint must not just say the answer.
  const hintWords = (p.hint ?? '').toUpperCase().split(/[^A-Z]+/);
  for (const t of [...texts, ...p.theme.toUpperCase().split(/[^A-Z]+/).filter((w) => w.length > 3)]) {
    if (hintWords.includes(t)) say(`the hint says ${t}`);
  }
  return bad;
}

/** Problems across the set: no answer or theme repeats. */
export function setProblems(set: readonly SearchPuzzle[]): string[] {
  const bad = set.flatMap(problemsWith);
  const seen = new Map<string, string>();
  const themes = new Set<string>();
  for (const p of set) {
    if (themes.has(p.theme)) bad.push(`theme ${p.theme} is used twice`);
    themes.add(p.theme);
    for (const t of [p.big, ...p.words].map(squeeze)) {
      const before = seen.get(t);
      if (before) bad.push(`${t} is in both ${before} and ${p.theme}`);
      seen.set(t, p.theme);
    }
  }
  return bad;
}
