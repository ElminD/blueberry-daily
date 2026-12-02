// The cat tower: a blue-grey carpeted cat tree, built from floor tiles that stack without a seam, so
// it can go on for as long as she scrolls. Every floor is the same size: three posts, a board across
// the bottom, and two bays between the posts. Each bay holds one thing: nothing, a little house with
// a door, a house with a round window, a hammock, a cardboard box, a pink cushioned bed, or a shelf to hang off. The pieces
// are drawn in code, not typed out as grids, because they are big and mostly carpet.
//
// The cats get parts that only exist here: just a head (for the window, the hammock and the box),
// a long dangling body (for hanging off a shelf, head and paws above it, the rest below), a back
// view for scratching a rope post, and paws to hook over an edge. They reuse each cat's own head, so the faces match
// the rest of the app.
import { blueberryLayers } from '../blueberry';
import type { ReactionName } from '../blueberry';
import { coconutLayers, type CoconutToyName } from '../coconut';
import { composeLayers, type ComposedSprite, type Layer } from '../compose';
import { figLayers } from '../fig';
import { lemonLayers } from '../lemon';

export const TOWER_CATS = ['blueberry', 'lemon', 'coconut', 'fig'] as const;
export type TowerCat = (typeof TOWER_CATS)[number];

/** One floor tile, in sprite pixels. */
export const TOWER_WIDTH = 104;
export const FLOOR_HEIGHT = 52;
/** The top row of the board every floor ends with: what a cat stands on. */
export const BOARD_Y = 46;
const BOARD_X = 1;
const BOARD_W = TOWER_WIDTH - 2;
/** The left edge of each of the three posts, and how wide a post is. */
export const POST_X = [3, 47, 91] as const;
export const POST_W = 10;
/** The left edge of each bay between the posts, how wide a bay is, and where a 32-wide cat goes in it. */
export const BAY_X = [13, 57] as const;
export const BAY_W = 34;
export const CAT_X = [14, 58] as const;

export type BayIndex = 0 | 1;
export type PostIndex = 0 | 1 | 2;

export const BAY_KINDS = ['open', 'door', 'window', 'hammock', 'heavy-hammock', 'box', 'bed', 'shelf'] as const;
export type BayKind = (typeof BAY_KINDS)[number];

/** What a floor is made of. */
export interface FloorShape {
  readonly bays: readonly [BayKind, BayKind];
  /** One post can be wound in sisal rope. */
  readonly sisal?: PostIndex;
  /** The floor the tower starts with: its posts end in rounded tops. */
  readonly top?: boolean;
}

/** The houses fill a bay from here down to the board. */
const HOUSE_Y = 6;
/** The doorway of a house, measured from its bay's left edge: big enough for a loafing cat. */
export const DOOR = { x: 3, y: 18, w: 28, h: BOARD_Y - 18 };
/** The round window of a house: its middle and radius, and the box round it where a head may show. */
const WINDOW = { cx: 16.5, cy: 25, r: 12 };
export const WINDOW_HOLE = { x: 4, y: 12, w: 26, h: 27 };
/** Where a head goes to look out of the window. */
export const WINDOW_HEAD_Y = 15;
/** The shelf a cat can hang off: a short ledge across the bay. */
export const SHELF_Y = 19;
const SHELF_H = 5;
/** The cardboard box that sits on the board. */
const BOX = { x: 2, y: 33, w: 30, h: BOARD_Y - 33 };
/** Where a head goes to look out over the top of the box. */
export const BOX_HEAD_Y = 15;
/** The cushioned bed: a pink bolster round a soft middle. A cat lies this many rows down into it. */
const BED = { x: 0, y: 32, w: 34, h: BOARD_Y - 32 };

/** A small drawing surface that ends up as a sprite. */
class Canvas {
  readonly pixels: (string | null)[];
  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.pixels = new Array<string | null>(width * height).fill(null);
  }
  set(x: number, y: number, ch: string | null): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.pixels[y * this.width + x] = ch;
  }
  rect(x: number, y: number, w: number, h: number, ch: string | null): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, ch);
  }
  /** Draws the rows of a little grid; '.' leaves what is there. `swap` renames characters. */
  stamp(grid: readonly string[], x: number, y: number, swap: Readonly<Record<string, string>> = {}): void {
    grid.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx]!;
        if (ch !== '.') this.set(x + rx, y + ry, swap[ch] ?? ch);
      }
    });
  }
  done(): ComposedSprite {
    return { width: this.width, height: this.height, pixels: this.pixels };
  }
}

/** A steady pseudo-random number in [0, 1) for a pixel, so the carpet's flecks never shimmer. */
function fleck(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Plush carpet: mostly the base blue-grey, with a few lighter and darker tufts. */
function tuft(x: number, y: number): string {
  const f = fleck(x, y);
  return f < 0.1 ? '0' : f > 0.9 ? '9' : '8';
}

/** A carpeted post from the top of the tile to the board. `top` rounds it off where the tower ends. */
function carpetPost(c: Canvas, x: number, top: number): void {
  for (let y = top; y < BOARD_Y; y++) {
    c.set(x, y, '$');
    c.set(x + 1, y, '0');
    for (let i = 2; i < POST_W - 2; i++) c.set(x + i, y, tuft(x + i, y));
    c.set(x + POST_W - 2, y, '9');
    c.set(x + POST_W - 1, y, '$');
  }
  if (top > 0) {
    c.rect(x + 1, top - 1, POST_W - 2, 1, '$');
    c.set(x, top, null);
    c.set(x + POST_W - 1, top, null);
    c.set(x + 1, top, '$');
    c.set(x + POST_W - 2, top, '$');
  }
}

/** The same post wound in sisal rope, with a carpet collar top and bottom. */
function sisalPost(c: Canvas, x: number): void {
  carpetPost(c, x, 0);
  for (let y = 3; y < BOARD_Y - 3; y++) {
    const seam = y % 3 === 0;
    c.set(x, y, 'b');
    c.set(x + POST_W - 1, y, 'b');
    for (let i = 1; i < POST_W - 1; i++) c.set(x + i, y, seam || i === POST_W - 2 ? '=' : '+');
  }
  c.rect(x, 2, POST_W, 1, '$');
  c.rect(x, BOARD_Y - 3, POST_W, 1, '$');
}

/** A slab of carpet with an outline: the board, a shelf. */
function slab(c: Canvas, x: number, y: number, w: number, h: number): void {
  const bottom = y + h - 1;
  for (let xx = x; xx < x + w; xx++) {
    c.set(xx, y, '$');
    c.set(xx, y + 1, '0');
    for (let yy = y + 2; yy < bottom - 1; yy++) c.set(xx, yy, tuft(xx, yy));
    if (h > 4) c.set(xx, bottom - 1, '9');
    c.set(xx, bottom, '$');
  }
  for (let yy = y + 1; yy < bottom; yy++) {
    c.set(x, yy, '$');
    c.set(x + w - 1, yy, '$');
  }
  for (const xx of [x, x + w - 1]) {
    c.set(xx, y, null);
    c.set(xx, bottom, null);
  }
}

/** How a hammock hangs: `rim` is how far its lip dips in the middle, `sag` how far its belly does. */
interface Hang {
  readonly rim: number;
  readonly sag: number;
  /** A heavier cat flattens the bottom of the curve. */
  readonly power: number;
}
const HAMMOCK_Y = 22;
const LIGHT_HANG: Hang = { rim: 4, sag: 15, power: 3 };
/** Coconut's: the lip is dragged right down and the belly stops one pixel above the board. */
const HEAVY_HANG: Hang = { rim: 10, sag: BOARD_Y - 1 - HAMMOCK_Y, power: 4 };
const hangOf = (kind: BayKind): Hang => (kind === 'heavy-hammock' ? HEAVY_HANG : LIGHT_HANG);

/** The hammock's lip and belly at a column of its bay (0 to BAY_W - 1). */
function hammockCurve(hang: Hang, column: number): { rim: number; bottom: number } {
  const half = (BAY_W - 1) / 2;
  const t = Math.abs((column - half) / half);
  return {
    rim: Math.round(HAMMOCK_Y + hang.rim * (1 - t * t)),
    bottom: Math.round(HAMMOCK_Y + hang.sag * (1 - t ** hang.power)),
  };
}

/** Where a head goes in a hammock so its chin tucks just under the lip. */
export function hammockHeadY(heavy: boolean): number {
  return HAMMOCK_Y + (heavy ? HEAVY_HANG : LIGHT_HANG).rim + 3 - 20;
}

const PAW = ['.KKK.', 'KFFFK', 'KFKFK'];
/** Paws hooked over an edge. Lemon's are ginger, or they vanish against her dark face. */
const PAW_COLOR: Readonly<Record<TowerCat, string>> = { blueberry: 'G', lemon: 'g', coconut: 'G', fig: '3' };

/** What each cat's coat is made of: the main color, its stripes or brindle, and a patch on the belly. */
const COATS: Readonly<Record<TowerCat, { readonly F: string; readonly D: string; readonly T: string }>> = {
  blueberry: { F: 'G', D: 'D', T: 'T' },
  lemon: { F: 'm', D: 'M', T: 'g' },
  coconut: { F: 'G', D: 'D', T: 'g' },
  fig: { F: '1', D: '2', T: '4' },
};

/** Whether a pixel of a house's front is part of its opening, the rim round it, or wall. */
function inOpening(kind: BayKind, x: number, y: number): 'open' | 'edge' | 'wall' {
  if (kind === 'window') {
    const reach = Math.hypot(x - WINDOW.cx, y - WINDOW.cy);
    return reach <= WINDOW.r ? 'open' : reach <= WINDOW.r + 1.2 ? 'edge' : 'wall';
  }
  // The door: straight sides and an arched top.
  const radius = 8;
  const within = (px: number, py: number) => {
    if (px < DOOR.x || px >= DOOR.x + DOOR.w || py < DOOR.y) return false;
    if (py >= DOOR.y + radius) return true;
    const left = DOOR.x + radius - 0.5;
    const right = DOOR.x + DOOR.w - radius - 0.5;
    const dx = px < left ? left - px : px > right ? px - right : 0;
    return Math.hypot(dx, DOOR.y + radius - 0.5 - py) <= radius;
  };
  if (within(x, y)) return 'open';
  return within(x - 1, y) || within(x + 1, y) || within(x, y + 1) ? 'edge' : 'wall';
}

/** What is behind a cat in a bay. */
function bayBack(c: Canvas, kind: BayKind, bx: number): void {
  if (kind === 'door' || kind === 'window') {
    // The dark inside of the house, wherever its opening is.
    for (let y = HOUSE_Y; y < BOARD_Y; y++) {
      for (let x = 0; x < BAY_W; x++) if (inOpening(kind, x, y) === 'open') c.set(bx + x, y, '%');
    }
    // A pink cushion on the floor of the house with a door.
    if (kind === 'door') {
      c.rect(bx + DOOR.x, BOARD_Y - 3, DOOR.w, 3, 'h');
      c.rect(bx + DOOR.x, BOARD_Y - 3, DOOR.w, 1, 'j');
    }
  } else if (kind === 'hammock' || kind === 'heavy-hammock') {
    const hang = hangOf(kind);
    for (let x = 0; x < BAY_W; x++) {
      const { rim, bottom } = hammockCurve(hang, x);
      const backRim = Math.max(HAMMOCK_Y - 1, rim - 3);
      for (let y = backRim; y <= bottom; y++) c.set(bx + x, y, y === backRim ? '$' : '9');
    }
    // The rings it hangs from, on the posts either side.
    for (const x of [bx - 1, bx + BAY_W]) c.rect(x, HAMMOCK_Y - 2, 1, 5, 'l');
  } else if (kind === 'box') {
    // The back flap, standing up behind whoever is inside.
    c.rect(bx + BOX.x, BOX.y - 5, BOX.w, 6, 'b');
    c.rect(bx + BOX.x + 1, BOX.y - 4, BOX.w - 2, 5, '=');
  } else if (kind === 'bed') {
    // The far side of the bolster and the soft middle the cat lies on.
    const x = bx + BED.x;
    c.rect(x + 2, BED.y, BED.w - 4, 1, 'i');
    c.rect(x + 1, BED.y + 1, BED.w - 2, 4, 'i');
    c.rect(x + 2, BED.y + 1, BED.w - 4, 3, 'h');
    c.rect(x + 3, BED.y + 1, BED.w - 6, 1, 'j');
    c.rect(x + 1, BED.y + 5, BED.w - 2, BED.h - 5, 'j');
  } else if (kind === 'shelf') {
    slab(c, bx, SHELF_Y, BAY_W, SHELF_H);
  }
}

/** What is in front of a cat in a bay. Returns whether it drew anything. */
function bayFront(c: Canvas, kind: BayKind, bx: number, cat?: TowerCat): boolean {
  if (kind === 'door' || kind === 'window') {
    for (let y = HOUSE_Y; y < BOARD_Y; y++) {
      for (let x = 0; x < BAY_W; x++) {
        const part = inOpening(kind, x, y);
        if (part === 'open') continue;
        const rim = y === HOUSE_Y || x === 0 || x === BAY_W - 1;
        c.set(bx + x, y, rim || part === 'edge' ? '$' : y === HOUSE_Y + 1 ? '0' : tuft(bx + x, y));
      }
    }
    // A little heart cut out above the door.
    if (kind === 'door') c.stamp(['$$.$$', '%%$%%', '%%%%%', '$%%%$', '$$%$$'], bx + 15, HOUSE_Y + 4);
    return true;
  }
  if (kind === 'hammock' || kind === 'heavy-hammock') {
    const hang = hangOf(kind);
    for (let x = 0; x < BAY_W; x++) {
      const { rim, bottom } = hammockCurve(hang, x);
      for (let y = rim; y <= bottom; y++) {
        const shade = y >= bottom - 2 || fleck(bx + x, y) < 0.08 ? '8' : '0';
        // Pulled tight, Coconut's has creases running down it.
        const crease = kind === 'heavy-hammock' && (x === 7 || x === 12 || x === BAY_W - 8 || x === BAY_W - 13) && y % 2 === 0;
        c.set(bx + x, y, y === rim || y === bottom ? '$' : crease && y > rim + 1 && y < bottom - 2 ? '9' : shade);
      }
    }
    if (cat) for (const x of [5, BAY_W - 10]) c.stamp(PAW, bx + x, hammockCurve(hang, x + 2).rim - 2, { F: PAW_COLOR[cat] });
    return true;
  }
  if (kind === 'box') {
    const x = bx + BOX.x;
    c.rect(x, BOX.y, BOX.w, BOX.h, 'b');
    c.rect(x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2, '+');
    c.rect(x + 1, BOX.y + BOX.h - 3, BOX.w - 2, 2, '=');
    // A strip of tape down the middle and the side flaps folded out.
    c.rect(x + BOX.w / 2 - 2, BOX.y + 1, 4, BOX.h - 2, 'Z');
    for (const flap of [x - 2, x + BOX.w - 1]) {
      c.rect(flap, BOX.y, 3, 5, 'b');
      c.rect(flap + 1, BOX.y + 1, 1, 3, '=');
    }
    if (cat) for (const px of [5, BAY_W - 10]) c.stamp(PAW, bx + px, BOX.y - 2, { F: PAW_COLOR[cat] });
    return true;
  }
  if (kind === 'bed') {
    // The near side of the bolster, plump and rounded, over the edge of whoever is curled up in it.
    const x = bx + BED.x;
    const top = BOARD_Y - 9;
    c.rect(x + 2, top, BED.w - 4, 9, '7');
    c.rect(x + 1, top + 1, BED.w - 2, 7, '7');
    c.rect(x, top + 2, BED.w, 5, '7');
    c.rect(x + 2, top + 1, BED.w - 4, 7, 'h');
    c.rect(x + 1, top + 2, BED.w - 2, 5, 'h');
    c.rect(x + 3, top + 2, BED.w - 6, 2, 'j');
    c.rect(x + 2, top + 6, BED.w - 4, 2, 'i');
    for (let sx = x + 6; sx < x + BED.w - 4; sx += 7) c.rect(sx, top + 4, 1, 3, 'i');
    return true;
  }
  if (kind === 'shelf' && cat) {
    // Front paws hooked over the shelf, either side of the chin.
    for (const px of [6, BAY_W - 11]) c.stamp(PAW, bx + px, SHELF_Y - 1, { F: PAW_COLOR[cat] });
    return true;
  }
  return false;
}

const sprites = new Map<string, ComposedSprite | undefined>();
function cached<T extends ComposedSprite | undefined>(key: string, draw: () => T): T {
  if (!sprites.has(key)) sprites.set(key, draw());
  return sprites.get(key) as T;
}

const shapeKey = (shape: FloorShape) => `${shape.bays.join('+')}:${shape.sisal ?? ''}:${shape.top ? 'top' : ''}`;

/** The part of a floor that sits behind the cats: posts, board, and the far side of whatever is in each bay. */
export function towerBack(shape: FloorShape): ComposedSprite {
  return cached(`back:${shapeKey(shape)}`, () => {
    const c = new Canvas(TOWER_WIDTH, FLOOR_HEIGHT);
    POST_X.forEach((x, post) => {
      if (shape.sisal === post && !shape.top) sisalPost(c, x);
      else carpetPost(c, x, shape.top ? 14 : 0);
    });
    slab(c, BOARD_X, BOARD_Y, BOARD_W, FLOOR_HEIGHT - BOARD_Y);
    shape.bays.forEach((kind, bay) => bayBack(c, kind, BAY_X[bay as BayIndex]));
    return c.done();
  });
}

/**
 * The part of a floor drawn over the cats: house fronts round their openings, the near side of a
 * hammock, the front of a box. A cat in a bay gets its paws hooked over the edge. Undefined when the
 * floor has nothing in front.
 */
export function towerFront(shape: FloorShape, paws?: { readonly bay: BayIndex; readonly cat: TowerCat }): ComposedSprite | undefined {
  return cached(`front:${shapeKey(shape)}:${paws ? `${paws.bay}${paws.cat}` : ''}`, () => {
    const c = new Canvas(TOWER_WIDTH, FLOOR_HEIGHT);
    let drew = false;
    shape.bays.forEach((kind, bay) => {
      if (bayFront(c, kind, BAY_X[bay as BayIndex], paws?.bay === bay ? paws.cat : undefined)) drew = true;
    });
    return drew ? c.done() : undefined;
  });
}

/**
 * The rip that opens in Coconut's hammock when it is poked: a V-shaped tear down from the lip near
 * one ring, with pale sky showing through and loose threads either side. One bay wide.
 */
export function towerRip(): ComposedSprite {
  return cached('rip', () => {
    const c = new Canvas(BAY_W, FLOOR_HEIGHT);
    const x = 7;
    const { rim, bottom } = hammockCurve(HEAVY_HANG, x);
    const depth = Math.min(12, bottom - rim - 3);
    for (let i = 0; i <= depth; i++) {
      const half = Math.round((1 - i / depth) * 3);
      const lean = Math.round(i / 3) % 2;
      for (let dx = -half; dx <= half; dx++) c.set(x + dx + lean, rim + i, 'H');
      c.set(x - half - 1 + lean, rim + i, '%');
      c.set(x + half + 1 + lean, rim + i, '%');
    }
    // Threads that have pulled loose.
    c.set(x - 5, rim - 2, '0');
    c.set(x - 4, rim - 3, '0');
    c.set(x + 5, rim - 2, '0');
    c.set(x + 6, rim - 4, '0');
    return c.done();
  });
}

/** A pompom on a string, hanging from the board above. */
export function towerPompom(): ComposedSprite {
  return cached('pompom', () =>
    composeLayers(7, 20, [
      {
        grid: [
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '...l...',
          '..iii..',
          '.ijhhi.',
          'ijjhhhi',
          'ihhhhhi',
          'ihhhhii',
          '.ihhii.',
          '..iii..',
        ],
      },
    ]),
  );
}

export const SCRATCH_WIDTH = 32;
export const SCRATCH_HEIGHT = 38;
/** The column of the sprite that goes on the middle of the post. */
export const SCRATCH_SPINE = 13;

/** Paints one body part, then draws its outline round it and lays it over what is already there. */
function part(c: Canvas, paint: (set: (x: number, y: number, ch: string) => void) => void): void {
  const cells = new Map<string, string>();
  paint((x, y, ch) => cells.set(`${Math.round(x)},${Math.round(y)}`, ch));
  for (const key of [...cells.keys()]) {
    const [x, y] = key.split(',').map(Number) as [number, number];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!cells.has(`${x + dx},${y + dy}`)) c.set(x + dx, y + dy, 'K');
    }
  }
  for (const [key, ch] of cells) {
    const [x, y] = key.split(',').map(Number) as [number, number];
    c.set(x, y, ch);
  }
}

/** How many frames the scratch has: left paw high, both level, right paw high. */
export const SCRATCH_FRAMES = [0, 1, 2] as const;
export type ScratchFrame = (typeof SCRATCH_FRAMES)[number];

/** The mitts a scratching cat shows: a shade lighter than the coat, so they stand out on the rope. */
const MITT: Readonly<Record<TowerCat, string>> = { blueberry: 'L', lemon: 'g', coconut: 'L', fig: '3' };

/**
 * A cat having a proper scratch, seen from behind: stood up against the post on short back legs, a
 * long back with a hint of haunch, a small round head with both ears up, and a front leg going
 * straight up either side of the head to a mitt on the rope. The legs are apart, so the rope shows
 * between them. Only the front legs change between frames (left paw high, both level, right paw
 * high), so playing them in turn rakes the rope while the cat stays planted. Coconut is a pear.
 */
export function composeScratching(cat: TowerCat, frame: ScratchFrame): ComposedSprite {
  return cached(`scratch:${cat}:${frame}`, () => {
    // Lemon is nearly black, which would make her one dark shape from behind, so her back is drawn in
    // her lighter brindle with the black as the stripes.
    const { F, D, T } = cat === 'lemon' ? { F: 'M', D: 'm', T: 'g' } : COATS[cat];
    const c = new Canvas(SCRATCH_WIDTH, SCRATCH_HEIGHT);
    const mid = SCRATCH_SPINE;
    const fat = cat === 'coconut';
    const shoulders = 22;
    const hips = 32;
    const feet = SCRATCH_HEIGHT - 1;
    const widest = fat ? 10 : 7;
    const halfAt = (y: number) => {
      const t = (y - shoulders) / (hips - shoulders);
      // Shoulders, a slightly narrower waist, then out to the hips.
      const waist = (fat ? 6 : 4.5) + 1 * Math.abs(1 - t * 3.3) * (t < 0.3 ? 1 : 0);
      return t < 0.3 ? waist : (fat ? 6 : 4.5) + (widest - (fat ? 6 : 4.5)) * ((t - 0.3) / 0.7) ** 1.5;
    };

    // The tail: one open curve off the hip, out and up, with the tip free.
    part(c, (set) => {
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const x = mid + widest - 1 + 6 * t + 1.5 * Math.sin(t * Math.PI * 2);
        const y = hips - 1 - 13 * t;
        set(x, y, i % 6 < 2 ? D : F);
        set(x, y + 1, i % 6 < 2 ? D : F);
      }
    });

    // Short back legs tapering to small feet.
    for (const side of [-1, 1]) {
      part(c, (set) => {
        const x = mid + side * (widest - 3.5) - 0.5;
        for (let y = hips - 1; y <= feet - 2; y++) for (let dx = -1; dx <= 1; dx++) set(x + dx, y, F);
        for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy < 2; dy++) set(x + dx + side * 0.5, feet - 1 + dy - 1, F);
      });
    }

    // Front legs: thin, up either side of the head with a gap so the rope shows, then leaning in to a
    // mitt on the rope above it.
    const reach = (i: number) => (frame === 1 ? 2 : i === frame / 2 ? 0 : 4);
    ([-1, 1] as const).forEach((side, i) => {
      const top = reach(i);
      const mitt = mid + side * 4 - 0.5;
      part(c, (set) => {
        const line = (x0: number, y0: number, x1: number, y1: number) => {
          const steps = Math.ceil(Math.abs(y1 - y0)) * 2;
          for (let n = 0; n <= steps; n++) {
            const t = n / steps;
            const y = y0 + (y1 - y0) * t;
            set(x0 + (x1 - x0) * t, y, F);
            set(x0 + (x1 - x0) * t + side, y, Math.round(y) % 4 === 0 ? D : F);
          }
        };
        line(mitt + side, top + 3, mid + side * 8 - 0.5, 13);
        line(mid + side * 8 - 0.5, 13, mid + side * 6 - 0.5, shoulders + 2);
      });
      part(c, (set) => {
        for (let dx = -2; dx <= 2; dx++) for (let dy = 0; dy < 4; dy++) set(mitt + dx, top + dy, MITT[cat]);
      });
      // Two toe notches.
      for (const dx of [-1, 1]) {
        c.set(Math.round(mitt + dx), top, 'K');
        c.set(Math.round(mitt + dx), top + 1, 'K');
      }
    });

    // The long back, with the second color in uneven patches (Blueberry is plain tabby).
    part(c, (set) => {
      for (let y = shoulders; y <= hips + 2; y++) {
        const half = y > hips - 2 ? halfAt(hips - 2) - (y - hips + 2) * 1.5 : halfAt(y);
        for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half - 1); x++) {
          const fromSpine = Math.abs(x - mid + 0.5);
          const stripe = (y - shoulders) % 3 === 1 && fromSpine > 1 && fromSpine < half - 1;
          set(x, y, stripe ? D : F);
        }
      }
      if (cat !== 'blueberry') {
        const blob = (x: number, y: number) => {
          for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [1, -1]] as const) set(x + dx, y + dy, T);
        };
        blob(mid - 4, shoulders + 2);
        blob(mid + 1, hips - 6);
      }
    });
    // A hint of each haunch.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) c.set(Math.round(mid + side * (widest - 3 - i * 0.6) - 0.5), hips - 5 + i, 'K');
    }

    // The back of the head: round, narrower than the gap between the front legs so it has its own
    // outline all the way round, with two pointed ears standing clear above it against the rope.
    for (const side of [-1, 1]) {
      part(c, (set) => {
        const tip = mid + side * 3 - 0.5;
        for (let row = 0; row < 4; row++) for (let w = 0; w <= row; w++) set(tip - side * w * 0.5 + side * (row - w) * 0.5 - side * 0.5, 9 + row, F);
      });
    }
    part(c, (set) => {
      for (let y = 12; y <= 22; y++) {
        for (let x = mid - 6; x <= mid + 5; x++) {
          const dx = (x - mid + 0.5) / 5;
          const dy = (y - 17.5) / 4.2;
          if (dx * dx + dy * dy <= 1) set(x, y, y < 16 && Math.floor(Math.abs(x - mid + 0.5)) === 1 ? D : F);
        }
      }
    });
    return c.done();
  });
}

export interface TowerFace {
  /** One of Blueberry's faces. Lemon only has her calm one, so she keeps it. */
  readonly reaction?: Extract<ReactionName, 'calm' | 'wide-eyed' | 'awe' | 'blissful'>;
  /** Coconut's finger trap, if she is carrying it. */
  readonly toy?: CoconutToyName;
}

/** A cat's head and face as layers, without the body the sitting pose puts under it. */
function headLayers(cat: TowerCat, { reaction = 'calm', toy }: TowerFace): Layer[] {
  if (cat === 'blueberry') return blueberryLayers({ pose: 'sit', reaction }).slice(1);
  if (cat === 'lemon') return lemonLayers({ pose: 'sit' }).slice(1);
  if (cat === 'coconut') return coconutLayers({ pose: 'sit', reaction, toy }).slice(1);
  return figLayers({ pose: 'sit', reaction }).slice(1);
}

export const HEAD_HEIGHT = 21;

/** Just a cat's head, 32 wide and 21 tall: for the window, the hammock, the box and the shelf. */
export function composeTowerHead(cat: TowerCat, face: TowerFace = {}): ComposedSprite {
  return cached(`head:${cat}:${face.reaction ?? ''}:${face.toy ?? ''}`, () => composeLayers(32, HEAD_HEIGHT, headLayers(cat, face)));
}

/** Where the head of a cat hanging off the shelf goes: chin resting on it. */
export const HANG_HEAD_Y = SHELF_Y + 2 - HEAD_HEIGHT;
/** Where the dangling body starts: straight under the shelf. */
export const HANG_BODY_Y = SHELF_Y + SHELF_H - 1;
export const HANG_BODY_HEIGHT = BOARD_Y - 2 - HANG_BODY_Y;

/** The belly a hanging cat shows: a lighter oval, in the color that cat really has there. */
const BELLY: Readonly<Record<TowerCat, string>> = { blueberry: 'L', lemon: 'g', coconut: 'o', fig: '4' };

/**
 * The rest of a cat hanging off a shelf: a long, stretched body coming down from under it in the
 * cat's own striped coat, a small pale belly, back feet together, and a thin tail trailing off one
 * hip. Coconut's is a good deal rounder.
 */
export function composeHangingBody(cat: TowerCat): ComposedSprite {
  return cached(`hangbody:${cat}`, () => {
    const { F, D } = COATS[cat];
    const height = HANG_BODY_HEIGHT;
    const c = new Canvas(32, height);
    const rows = height - 4;
    const widest = cat === 'coconut' ? 11 : 6;
    // Stretched thin at the top where the weight pulls, pooling into a belly lower down.
    const halfAt = (row: number) => {
      const t = row / (rows - 1);
      const belly = Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.9));
      return Math.max(4, Math.round(4 + (widest - 4) * belly));
    };
    // The tail first: thin, off one hip, down and curling away.
    part(c, (set) => {
      const hip = 16 + halfAt(rows - 5) - 1;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        set(hip + 4 * Math.sin(t * Math.PI * 0.6) + 2 * t, rows - 6 + 9 * t, i % 5 < 2 ? D : F);
      }
    });
    // Back feet, side by side, toes pointing down.
    for (const x of [16 - 5, 16 + 1]) {
      part(c, (set) => {
        for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 4; dy++) set(x + 1 + dx - (x < 16 ? 0 : 1), rows - 1 + dy, F);
      });
    }
    part(c, (set) => {
      for (let row = 0; row < rows; row++) {
        const half = halfAt(row);
        for (let x = 16 - half + 1; x < 16 + half - 1; x++) {
          // A narrow oval, not a patch with corners.
          const tummy = half > 5 && ((x - 15.5) / 3.5) ** 2 + ((row - rows / 2) / (rows / 2 - 3)) ** 2 < 1;
          const stripe = row % 3 === 0 && !tummy;
          set(x, row, tummy ? BELLY[cat] : stripe ? D : F);
        }
      }
    });
    return c.done();
  });
}

/** The last row of a sprite with anything drawn on it: where its feet are. */
export function spriteBottom(sprite: ComposedSprite): number {
  for (let y = sprite.height - 1; y >= 0; y--) {
    for (let x = 0; x < sprite.width; x++) if (sprite.pixels[y * sprite.width + x] !== null) return y;
  }
  return 0;
}
