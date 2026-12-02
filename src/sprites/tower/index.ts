// The cat tower: a blue-grey carpeted tower with sisal posts, built from floor tiles that stack
// without a seam, so it can go on for as long as she scrolls. Each floor is the same size: two posts,
// a board to stand on at the bottom, and maybe a hammock, a cubby or a rope post. The pieces are
// drawn in code, not typed out as grids, because they are big and mostly carpet.
//
// The cats get three poses that only exist here: stretched out hanging by their front paws, just a
// head (for the hammock and the cubby), and a pair of paws to hug a post with. They reuse each cat's
// own head, so the faces match the rest of the app.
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
export const FLOOR_HEIGHT = 44;
/** The top row of the board every floor ends with: what a cat stands on. */
export const BOARD_Y = 38;
const BOARD_X = 2;
const BOARD_W = TOWER_WIDTH - 4;
/** The left edge of each post, and how wide a post is. */
export const POST_LEFT = 18;
export const POST_RIGHT = 76;
export const POST_W = 10;

/** The cubby's box and the round hole in its front. */
const CUBBY = { x: 30, y: 4, w: 44, h: BOARD_Y - 4, cx: 51.5, cy: 21, r: 12 };
/** The hole's bounding box: where a cat's head may show. */
export const CUBBY_HOLE = { x: 39, y: 8, w: 26, h: 27 };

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
  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return null;
    return this.pixels[y * this.width + x] ?? null;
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
  blit(sprite: ComposedSprite, x: number, y: number): void {
    sprite.pixels.forEach((ch, i) => {
      if (ch !== null) this.set(x + (i % sprite.width), y + Math.floor(i / sprite.width), ch);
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

/** The board across the bottom of every floor. */
function board(c: Canvas): void {
  const bottom = FLOOR_HEIGHT - 1;
  for (let x = BOARD_X; x < BOARD_X + BOARD_W; x++) {
    c.set(x, BOARD_Y, '$');
    c.set(x, BOARD_Y + 1, '0');
    for (let y = BOARD_Y + 2; y < bottom - 1; y++) c.set(x, y, tuft(x, y));
    c.set(x, bottom - 1, '9');
    c.set(x, bottom, '$');
  }
  for (let y = BOARD_Y + 1; y < bottom; y++) {
    c.set(BOARD_X, y, '$');
    c.set(BOARD_X + BOARD_W - 1, y, '$');
  }
  for (const x of [BOARD_X, BOARD_X + BOARD_W - 1]) {
    c.set(x, BOARD_Y, null);
    c.set(x, bottom, null);
  }
}

/** How a hammock hangs: `rim` is how far its lip dips in the middle, `sag` how far its belly does. */
interface Hang {
  readonly rim: number;
  readonly sag: number;
  /** A heavier cat flattens the bottom of the curve. */
  readonly power: number;
}
const HAMMOCK_Y = 16;
const HAMMOCK_LEFT = POST_LEFT + POST_W;
const HAMMOCK_RIGHT = POST_RIGHT - 1;
const LIGHT_HANG: Hang = { rim: 4, sag: 16, power: 2 };
/** Coconut's: the lip is dragged right down and the belly stops one pixel above the board. */
const HEAVY_HANG: Hang = { rim: 10, sag: BOARD_Y - 1 - HAMMOCK_Y, power: 4 };

function hammockCurve(hang: Hang, x: number): { rim: number; bottom: number } {
  const half = (HAMMOCK_RIGHT - HAMMOCK_LEFT) / 2;
  const t = Math.abs((x - HAMMOCK_LEFT - half) / half);
  return {
    rim: Math.round(HAMMOCK_Y + hang.rim * (1 - t * t)),
    bottom: Math.round(HAMMOCK_Y + hang.sag * (1 - t ** hang.power)),
  };
}

/** Where a head goes in a hammock so its chin tucks just under the lip. */
export function hammockHeadY(heavy: boolean): number {
  const hang = heavy ? HEAVY_HANG : LIGHT_HANG;
  return HAMMOCK_Y + hang.rim + 3 - 20;
}

/** The far side of the hammock, seen over its lip, and the rings it hangs from. */
function hammockBack(c: Canvas, hang: Hang): void {
  for (let x = HAMMOCK_LEFT; x <= HAMMOCK_RIGHT; x++) {
    const { rim, bottom } = hammockCurve(hang, x);
    const backRim = Math.max(HAMMOCK_Y - 1, rim - 3);
    for (let y = backRim; y <= bottom; y++) c.set(x, y, y === backRim ? '$' : '9');
  }
  for (const x of [HAMMOCK_LEFT - 1, HAMMOCK_RIGHT + 1]) c.rect(x, HAMMOCK_Y - 2, 1, 5, 'l');
}

/** The near side of the hammock, drawn over whoever is in it. */
function hammockFront(c: Canvas, hang: Hang): void {
  for (let x = HAMMOCK_LEFT; x <= HAMMOCK_RIGHT; x++) {
    const { rim, bottom } = hammockCurve(hang, x);
    for (let y = rim; y <= bottom; y++) {
      const shade = y >= bottom - 2 ? '8' : fleck(x, y) < 0.08 ? '8' : '0';
      c.set(x, y, y === rim || y === bottom ? '$' : shade);
    }
  }
}

const PAW = ['.KKK.', 'KFFFK', 'KFKFK'];
const WIDE_PAW = ['.KKKKKKK.', 'KFFFFFFFK', 'KFFKFKFFK', '.KKKKKKK.'];

/** What each cat's coat is made of: the main color, its stripes or brindle, and a patch on the belly. */
const COATS: Readonly<Record<TowerCat, { readonly F: string; readonly D: string; readonly T: string }>> = {
  blueberry: { F: 'G', D: 'D', T: 'T' },
  lemon: { F: 'm', D: 'M', T: 'g' },
  coconut: { F: 'G', D: 'D', T: 'g' },
  fig: { F: '1', D: '2', T: '4' },
};

const sprites = new Map<string, ComposedSprite>();
function cached(key: string, draw: () => ComposedSprite): ComposedSprite {
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = draw();
    sprites.set(key, sprite);
  }
  return sprite;
}

export const TOWER_STRUCTURES = ['plain', 'sisal-left', 'sisal-right', 'hammock', 'heavy-hammock', 'cubby'] as const;
export type TowerStructure = (typeof TOWER_STRUCTURES)[number];

/**
 * The part of a floor that sits behind the cats: posts, board, and the far side of any hammock or
 * cubby. `top` is the floor the tower starts with, where the posts end in rounded tops.
 */
export function towerBack(structure: TowerStructure, top = false): ComposedSprite {
  return cached(`back:${structure}:${top}`, () => {
    const c = new Canvas(TOWER_WIDTH, FLOOR_HEIGHT);
    const postTop = top ? 12 : 0;
    if (structure === 'sisal-left' && !top) sisalPost(c, POST_LEFT);
    else carpetPost(c, POST_LEFT, postTop);
    if (structure === 'sisal-right' && !top) sisalPost(c, POST_RIGHT);
    else carpetPost(c, POST_RIGHT, postTop);
    board(c);
    if (structure === 'hammock') hammockBack(c, LIGHT_HANG);
    if (structure === 'heavy-hammock') hammockBack(c, HEAVY_HANG);
    if (structure === 'cubby') c.rect(CUBBY_HOLE.x, CUBBY_HOLE.y, CUBBY_HOLE.w, CUBBY_HOLE.h, '%');
    return c.done();
  });
}

/**
 * The part of a floor drawn over the cats: the near side of a hammock (with the paws of whoever is
 * in it hooked over the lip), the front of the cubby round its hole, or the rope post a cat is
 * behind. Undefined when the floor has nothing in front.
 */
export function towerFront(structure: TowerStructure, cat?: TowerCat): ComposedSprite | undefined {
  if (structure === 'plain') return undefined;
  return cached(`front:${structure}:${cat ?? ''}`, () => {
    const c = new Canvas(TOWER_WIDTH, FLOOR_HEIGHT);
    if (structure === 'hammock' || structure === 'heavy-hammock') {
      const hang = structure === 'hammock' ? LIGHT_HANG : HEAVY_HANG;
      hammockFront(c, hang);
      if (hang === HEAVY_HANG) {
        // Pulled tight: creases run down the cloth from where it is tied.
        for (const x of [HAMMOCK_LEFT + 9, HAMMOCK_LEFT + 15, HAMMOCK_RIGHT - 9, HAMMOCK_RIGHT - 15]) {
          const { rim, bottom } = hammockCurve(hang, x);
          for (let y = rim + 2; y < bottom - 2; y += 2) c.set(x, y, '9');
        }
      }
      if (cat) {
        for (const x of [40, 59]) c.stamp(PAW, x, hammockCurve(hang, x + 2).rim - 2, { F: COATS[cat].F });
      }
    } else if (structure === 'cubby') {
      for (let y = CUBBY.y; y < CUBBY.y + CUBBY.h; y++) {
        for (let x = CUBBY.x; x < CUBBY.x + CUBBY.w; x++) {
          const edge = x === CUBBY.x || x === CUBBY.x + CUBBY.w - 1 || y === CUBBY.y;
          const reach = Math.hypot(x - CUBBY.cx, y - CUBBY.cy);
          if (reach <= CUBBY.r) continue;
          c.set(x, y, edge || reach <= CUBBY.r + 1.2 ? '$' : y === CUBBY.y + 1 ? '0' : tuft(x, y));
        }
      }
    } else {
      sisalPost(c, structure === 'sisal-left' ? POST_LEFT : POST_RIGHT);
    }
    return c.done();
  });
}

/** Where the paws of a cat hugging a post go, from the top of the floor. */
export const POST_PAWS_Y = 24;

/** Two front paws, one above the other, for a cat behind a rope post to hold it with. */
export function composePostPaws(cat: TowerCat): ComposedSprite {
  return cached(`paws:${cat}`, () => {
    const c = new Canvas(9, 10);
    for (const y of [0, 6]) c.stamp(WIDE_PAW, 0, y, { F: COATS[cat].F });
    return c.done();
  });
}

/** The rip that opens in Coconut's hammock when it is poked: a jagged line by the left ring. */
export function towerRip(): ComposedSprite {
  return cached('rip', () => {
    const c = new Canvas(TOWER_WIDTH, FLOOR_HEIGHT);
    const x = HAMMOCK_LEFT + 5;
    const { rim, bottom } = hammockCurve(HEAVY_HANG, x);
    for (let y = rim; y <= bottom; y++) c.set(x + (y % 2), y, '%');
    c.set(x - 1, rim - 1, '0');
    c.set(x + 2, rim - 2, '0');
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

/** Just a cat's head, 32 wide and 21 tall: for the hammock and the cubby, which hide the rest. */
export function composeTowerHead(cat: TowerCat, face: TowerFace = {}): ComposedSprite {
  return cached(`head:${cat}:${face.reaction ?? ''}:${face.toy ?? ''}`, () => composeLayers(32, HEAD_HEIGHT, headLayers(cat, face)));
}

export const HANGING_HEIGHT = 42;
/** How many rows of a hanging cat are paws that go over the board above. */
export const HANGING_GRIP = 7;

const GRIP_PAW = ['.KKK.', 'KFFFK', 'KFKFK', 'KFFFK', 'KFFFK', 'KFFFK', '.KFK.'];

/**
 * A cat hanging by the front paws: a paw hooked over the ledge either side, thin arms going down
 * behind the head, then a soft pear of a body with the back feet and tail dangling. Coconut's body
 * is a good deal rounder.
 */
export function composeHanging(cat: TowerCat, face: TowerFace = {}): ComposedSprite {
  return cached(`hang:${cat}:${face.reaction ?? ''}:${face.toy ?? ''}`, () => {
    const { F, D, T } = COATS[cat];
    const c = new Canvas(32, HANGING_HEIGHT);
    const headY = HANGING_GRIP;
    const jaw = headY + HEAD_HEIGHT - 1;
    for (const x of [1, 26]) {
      c.stamp(GRIP_PAW, x, 0, { F });
      c.rect(x + 1, HANGING_GRIP, 3, 14, 'K');
      c.rect(x + 2, HANGING_GRIP, 1, 14, F);
    }
    const widest = cat === 'coconut' ? 13 : 8;
    const rows = HANGING_HEIGHT - 4 - jaw;
    // Round like a ball, with the widest part a little below the middle.
    const halfAt = (row: number) => {
      const t = (row - rows * 0.55) / (rows * 0.62);
      return Math.max(5, Math.round(widest * Math.sqrt(Math.max(0, 1 - t * t))));
    };
    for (let row = 0; row < rows; row++) {
      const half = halfAt(row);
      const y = jaw + row;
      const last = row === rows - 1;
      for (let x = 16 - half; x < 16 + half; x++) {
        const side = x === 16 - half || x === 16 + half - 1;
        const belly = Math.abs(x - 15.5) < half - 3 && row > 0 && row < rows - 2;
        const stripe = row % 2 === 0 && (x < 16 - half + 3 || x > 16 + half - 4);
        c.set(x, y, side || last ? 'K' : belly ? T : stripe ? D : F);
      }
    }
    // Back feet and the tail between them.
    const bottom = jaw + rows - 1;
    for (const x of [16 - 6, 16 + 2]) {
      c.rect(x, bottom, 4, 4, 'K');
      c.rect(x + 1, bottom, 2, 3, F);
    }
    c.rect(14, bottom, 4, 4, 'K');
    c.rect(15, bottom, 2, 3, D);
    c.blit(composeLayers(32, HEAD_HEIGHT, headLayers(cat, face)), 0, headY);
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
