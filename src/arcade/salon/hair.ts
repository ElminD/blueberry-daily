// Draws the wigs. A wig is not a typed grid: it is drawn in code from the hair's state (color, each
// lock's length and finish, bangs, ponytail, shampoo foam), because every snip and every pass of the
// styler changes it. The portrait is bigger than a cat sprite so there is room for volume above the
// ears and for hair down past the paws.
import type { ComposedSprite } from '../../sprites/compose';
import type { Finish, Hair, WigColor } from './rules';

/** The portrait canvas, and where the 32x32 cat sits in it. */
export const PORTRAIT_SIZE = 48;
export const CAT_X = 8;
export const CAT_Y = 12;
/** The row hair lengths are counted from: a length of n ends on row LENGTH_TOP + n. */
export const LENGTH_TOP = 17;
/** The first row of the bangs, just above the eyes. */
export const BANGS_TOP = 17;

const SIZE = PORTRAIT_SIZE;
/** Each side curtain of hair is this wide; the face shows between them. */
const SIDE_W = 12;
const LEFT_X = 2;
const RIGHT_X = SIZE - LEFT_X - SIDE_W;
const FACE_X0 = LEFT_X + SIDE_W;
const FACE_X1 = RIGHT_X - 1;
const CURTAIN_TOP = 16;

interface Shades {
  readonly base: string;
  readonly dark: string;
  readonly light: string;
  readonly line: string;
}

/** Each wig color as palette characters that already exist: base, shadow, shine and outline. */
export const WIG_SHADES: Readonly<Record<WigColor, Shades>> = {
  blonde: { base: 'Y', dark: 'y', light: 'Z', line: 'J' },
  brunette: { base: 'c', dark: 'b', light: 'T', line: 'K' },
  black: { base: 'M', dark: 'm', light: 'G', line: 'B' },
  pink: { base: 'h', dark: 'i', light: 'j', line: 'k' },
  red: { base: 'R', dark: 'r', light: 'O', line: 'K' },
  blue: { base: 'U', dark: 'u', light: 'V', line: 'Q' },
  purple: { base: 'z', dark: 'x', light: 'j', line: 'k' },
  silver: { base: 'l', dark: '3', light: 'W', line: '2' },
  mint: { base: 'F', dark: 'f', light: 'Z', line: 'X' },
};

type Shade = 'base' | 'dark' | 'light' | 'dirt' | 'drip';

/** A steady pseudo-random number in [0, 1) for a pixel, so messy hair does not shimmer between redraws. */
function fleck(x: number, y: number, salt = 0): number {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The wig being drawn: one shade per pixel, turned into palette characters (with an outline) at the end. */
class WigCanvas {
  readonly shades: (Shade | null)[] = new Array<Shade | null>(SIZE * SIZE).fill(null);
  put(x: number, y: number, shade: Shade | null): void {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    this.shades[y * SIZE + x] = shade;
  }
  has(x: number, y: number): boolean {
    // Off the canvas counts as hair, so hair that runs off the bottom is not outlined there.
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return true;
    return this.shades[y * SIZE + x] !== null;
  }
}

/** How far a row of a lock sways sideways, which is most of what tells the styles apart. */
function sway(finish: Finish, y: number, bottom: number, side: -1 | 1): number {
  switch (finish) {
    case 'waves':
      return Math.round(Math.sin((y * Math.PI) / 4)) * side;
    case 'curls':
      return Math.round(Math.sin((y * Math.PI) / 2)) * side;
    case 'blowout':
      // The ends flick outward.
      return side * Math.max(0, Math.min(2, 3 - (bottom - y)));
    case 'raw':
      return Math.round(fleck(0, y >> 1, 7) * 2 - 1);
    case 'frizz':
      return Math.round(fleck(0, y, 11) * 2 - 1);
    default:
      return 0;
  }
}

/** The shade of one pixel of a lock, or null for a gap. `c` is the column inside the lock, `w` its width. */
function lockShade(finish: Finish, c: number, w: number, y: number, bottom: number, x: number): Shade | null {
  const fromEnd = bottom - y;
  switch (finish) {
    case 'sleek':
      return c % 4 === 0 ? 'dark' : c % 4 === 2 ? 'light' : 'base';
    case 'waves':
      return c % 4 === 0 ? 'dark' : c % 4 === 2 && y % 8 < 4 ? 'light' : 'base';
    case 'curls': {
      const v = (y + (c % 4)) % 4;
      return v === 0 ? 'dark' : v === 2 ? 'light' : 'base';
    }
    case 'blowout':
      if (fromEnd < 3 && c % 2 === 1) return 'light';
      if (y >= CURTAIN_TOP + 3 && y <= CURTAIN_TOP + 6 && c % 2 === 1) return 'light';
      return c % 6 === 0 ? 'dark' : 'base';
    case 'limp':
      // Stringy at the ends.
      if (fromEnd < 5 && c % 2 === 1) return null;
      return c % 2 === 0 ? 'dark' : 'base';
    case 'frizz':
      return fleck(x, y, 3) > 0.75 ? 'light' : fleck(x, y, 5) < 0.2 ? 'dark' : 'base';
    case 'raw':
      if (fromEnd < 3 && fleck(x, y, 2) < 0.4) return null;
      return fleck(x, y, 1) < 0.14 ? 'dirt' : c % 4 === 0 ? 'dark' : 'base';
    case 'wet':
      if (fromEnd < 2 && c % 3 !== 0) return null;
      return c % 3 === 1 ? 'base' : 'dark';
    case 'dry':
      if (fromEnd < 1 && fleck(x, y, 4) < 0.5) return null;
      return c % 4 === 0 ? 'dark' : 'base';
    default:
      return 'base';
  }
}

/** Draws one hanging lock, `w` wide from `x0`, from `top` down to `bottom`. */
function drawLock(wig: WigCanvas, finish: Finish, x0: number, w: number, top: number, bottom: number, side: -1 | 1): void {
  for (let y = top; y <= bottom; y++) {
    const dx = sway(finish, y, bottom, side);
    for (let c = 0; c < w; c++) {
      // Mirror the columns on the right side so both curtains shade toward the face.
      const col = side === 1 ? w - 1 - c : c;
      const shade = lockShade(finish, col, w, y, bottom, x0 + c);
      if (shade) wig.put(x0 + c + dx, y, shade);
    }
    // Frizz throws stray hairs out past the edge.
    if (finish === 'frizz' && fleck(x0, y, 9) > 0.55) wig.put(side === 1 ? x0 + w + dx : x0 - 1 + dx, y, 'light');
  }
  if (finish === 'wet' && bottom + 2 < SIZE) wig.put(x0 + (w >> 1), bottom + 2, 'drip');
}

/** The finish most of the hair has, which sets how the top of the head looks. */
export function mainFinish(hair: Hair): Finish {
  const counts = new Map<Finish, number>();
  for (const s of hair.sections) counts.set(s.finish, (counts.get(s.finish) ?? 0) + 1);
  let best: Finish = 'dry';
  let most = 0;
  for (const [finish, n] of counts) {
    if (n > most) {
      best = finish;
      most = n;
    }
  }
  return best;
}

/** Half-widths of the dome over the head, row by row from its top. */
const DOME = [7, 11, 15, 18, 20, 21, 22];

/** The hair on top of the head: a dome from above the ears down to the brow. Ears poke through it. */
function drawCap(wig: WigCanvas, finish: Finish, narrow: boolean, isEar: (x: number, y: number) => boolean): number {
  const top = finish === 'blowout' ? 7 : finish === 'wet' || finish === 'limp' ? 10 : finish === 'curls' ? 8 : 9;
  const maxHalf = narrow ? 13 : 22;
  for (let y = top; y <= 16; y++) {
    const half = Math.min(maxHalf, DOME[Math.min(DOME.length - 1, y - top)]!);
    for (let x = 24 - half; x <= 23 + half; x++) {
      if (isEar(x, y)) continue;
      const fromPart = x < 24 ? 23 - x : x - 24;
      let shade: Shade = 'base';
      if (finish === 'curls') {
        const v = (x + y) % 4;
        shade = v === 0 ? 'dark' : v === 2 ? 'light' : 'base';
      } else if (finish === 'wet' || finish === 'limp') {
        shade = fromPart % 3 === 1 ? 'base' : 'dark';
      } else if (finish === 'raw') {
        if (y === top && fleck(x, y, 6) < 0.5) continue;
        shade = fleck(x, y, 1) < 0.14 ? 'dirt' : fromPart % 5 === 0 ? 'dark' : 'base';
      } else if (finish === 'frizz') {
        shade = fleck(x, y, 3) > 0.75 ? 'light' : fleck(x, y, 5) < 0.2 ? 'dark' : 'base';
      } else {
        // A center part and a band of shine either side of it.
        if (fromPart === 0 && y > top) shade = 'dark';
        else if (y - top >= 2 && y - top <= 3 && fromPart >= 4 && fromPart <= 11) shade = 'light';
        else if (finish === 'dry' && fromPart % 5 === 0) shade = 'dark';
      }
      wig.put(x, y, shade);
    }
    // Flyaways above a messy head.
    if ((finish === 'raw' || finish === 'frizz') && y === top) {
      for (let x = 24 - half; x <= 23 + half; x++) if (fleck(x, y, 8) > 0.8) wig.put(x, y - 1, finish === 'frizz' ? 'light' : 'base');
    }
  }
  return top;
}

/** A fringe across the forehead with a slightly choppy edge. */
function drawBangs(wig: WigCanvas, rows: number): void {
  for (let i = 0; i < rows; i++) {
    const y = BANGS_TOP + i;
    for (let x = FACE_X0; x <= FACE_X1; x++) {
      if (i === rows - 1 && x % 3 === 1) continue;
      wig.put(x, y, x % 3 === 0 ? 'dark' : i === 0 && x % 3 === 1 ? 'light' : 'base');
    }
  }
}

/** Where the blobs of shampoo foam go, most visible first. */
const FOAM_SPOTS: readonly (readonly [number, number])[] = [
  [22, 9], [8, 20], [38, 19], [14, 11], [31, 10], [5, 28], [40, 27], [26, 13], [10, 15], [36, 14], [7, 35], [39, 34], [18, 8], [42, 21],
];
const FOAM: readonly string[] = ['.WW.', 'WWWS', 'WWSS', '.SS.'];

export interface PortraitOptions {
  /** The cat under the wig, a 32x32 sprite in the shared head frame. Leave out for a wig on its own. */
  readonly cat?: ComposedSprite | null;
  /** Leave out for the cat with no wig. */
  readonly hair?: Hair | null;
}

/**
 * The client in the mirror: the cat, then the wig over it. Returns a 48x48 sprite.
 */
export function composePortrait({ cat = null, hair = null }: PortraitOptions): ComposedSprite {
  const pixels = new Array<string | null>(SIZE * SIZE).fill(null);
  // A sprite that is not 32 wide (a guest from another generator) is centered on the same spot.
  const catX = cat ? CAT_X + Math.floor((32 - cat.width) / 2) : CAT_X;
  const catY = cat ? CAT_Y + (32 - cat.height) : CAT_Y;
  const catAt = (x: number, y: number): string | null => {
    if (!cat) return null;
    const cx = x - catX;
    const cy = y - catY;
    if (cx < 0 || cy < 0 || cx >= cat.width || cy >= cat.height) return null;
    return cat.pixels[cy * cat.width + cx] ?? null;
  };
  if (cat) for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) pixels[y * SIZE + x] = catAt(x, y);
  if (!hair) return { width: SIZE, height: SIZE, pixels };

  const wig = new WigCanvas();
  const finish = mainFinish(hair);
  // The ear tips are the cat's top four rows: the wig goes round them, because cats in wigs keep their ears.
  const isEar = (x: number, y: number): boolean => y < CAT_Y + 4 && catAt(x, y) !== null;
  const capTop = drawCap(wig, finish, hair.ponytail, isEar);

  const n = hair.sections.length;
  if (hair.ponytail) {
    // Everything is gathered on top: a knot, an arch of hair, and the tail falling down the right side.
    const average = n === 0 ? 0 : Math.round(hair.sections.reduce((sum, s) => sum + s.length, 0) / n);
    const tailTop = 6;
    for (let x = 23; x <= 44; x++) {
      const t = (x - 23) / 21;
      const yc = tailTop - Math.round(Math.sin(t * Math.PI) * 3);
      for (let y = yc - 1; y <= yc + 1; y++) wig.put(x, y, y === yc - 1 ? 'light' : y === yc + 1 ? 'dark' : 'base');
    }
    drawLock(wig, finish, 38, 7, tailTop, Math.min(SIZE - 1, LENGTH_TOP + average - 3), 1);
    for (let y = capTop - 3; y < capTop; y++) for (let x = 21; x <= 26; x++) wig.put(x, y, 'base');
  } else if (n > 0) {
    const perSide = n / 2;
    const w = SIDE_W / perSide;
    hair.sections.forEach((section, i) => {
      const left = i < perSide;
      const x0 = left ? LEFT_X + i * w : RIGHT_X + (i - perSide) * w;
      drawLock(wig, section.finish, x0, w, CURTAIN_TOP, Math.min(SIZE - 1, LENGTH_TOP + section.length), left ? -1 : 1);
    });
  }
  if (hair.bangs !== null && hair.bangs > 0) drawBangs(wig, hair.bangs);

  const shades = WIG_SHADES[hair.color];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const shade = wig.shades[y * SIZE + x];
      if (!shade) continue;
      let ch: string;
      if (shade === 'drip') ch = 'S';
      else if (!wig.has(x - 1, y) || !wig.has(x + 1, y) || !wig.has(x, y - 1) || !wig.has(x, y + 1)) ch = shades.line;
      else if (shade === 'dirt') ch = 'D';
      else ch = shades[shade];
      pixels[y * SIZE + x] = ch;
    }
  }
  if (hair.ponytail) {
    // The hair tie: pink, or silver on a pink wig so it shows.
    const tie = hair.color === 'pink' || hair.color === 'red' ? 'l' : 'h';
    for (let x = 21; x <= 26; x++) pixels[(capTop - 1) * SIZE + x] = tie;
  }

  const blobs = Math.round(Math.min(1, Math.max(0, hair.lather ?? 0)) * FOAM_SPOTS.length);
  for (let b = 0; b < blobs; b++) {
    const [bx, by] = FOAM_SPOTS[b]!;
    FOAM.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (row[rx] !== '.') pixels[(by + ry) * SIZE + bx + rx] = row[rx]!;
    });
  }
  return { width: SIZE, height: SIZE, pixels };
}

/** A wig on its own, for the shelf she picks from. */
export function composeWigSwatch(color: WigColor): ComposedSprite {
  const lock = { length: 12, finish: 'sleek' as const, perfect: true, redos: 0 };
  const full = composePortrait({ hair: { color, sections: [lock, lock], bangs: 2, ponytail: false } });
  // Crop to the wig: the portrait leaves room for a ponytail above and a body below.
  const top = 8;
  const height = 24;
  return { width: SIZE, height, pixels: full.pixels.slice(top * SIZE, (top + height) * SIZE) };
}

/** The hair in words, for screen readers. */
export function describeHair(hair: Hair | null): string {
  if (!hair) return 'no wig yet';
  const finish = mainFinish(hair);
  const words: Readonly<Record<Finish, string>> = {
    raw: 'a dusty, overgrown',
    wet: 'a wet',
    dry: 'a dry, unstyled',
    limp: 'a limp',
    frizz: 'a frizzy',
    sleek: 'a sleek straight',
    waves: 'a wavy',
    blowout: 'a blown-out',
    curls: 'a curly',
  };
  return `${words[finish]} ${hair.color} wig${hair.bangs ? ' with bangs' : ''}${hair.ponytail ? ' in a high ponytail' : ''}`;
}
