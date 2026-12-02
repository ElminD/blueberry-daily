import { describe, expect, test } from 'vitest';
import { PALETTE } from '../palette';
import {
  BAY_KINDS,
  BAY_W,
  BAY_X,
  BOARD_Y,
  CAT_X,
  FLOOR_HEIGHT,
  HANG_BODY_HEIGHT,
  HANG_BODY_Y,
  POST_W,
  POST_X,
  TOWER_CATS,
  TOWER_WIDTH,
  composeHangingBody,
  SCRATCH_FRAMES,
  composeScratching,
  composeTowerHead,
  spriteBottom,
  towerBack,
  towerFront,
  towerPompom,
  towerRip,
  type BayKind,
} from '.';

const row = (sprite: { width: number; pixels: readonly (string | null)[] }, y: number) =>
  sprite.pixels.slice(y * sprite.width, (y + 1) * sprite.width).join(',');

describe('cat tower tiles', () => {
  test('the bays sit between the posts and a cat fits in one', () => {
    expect(BAY_X[0]).toBe(POST_X[0] + POST_W);
    expect(BAY_X[0] + BAY_W).toBe(POST_X[1]);
    expect(BAY_X[1]).toBe(POST_X[1] + POST_W);
    expect(BAY_X[1] + BAY_W).toBe(POST_X[2]);
    for (const bay of [0, 1] as const) {
      expect(CAT_X[bay]).toBeGreaterThanOrEqual(BAY_X[bay]);
      expect(CAT_X[bay] + 32).toBeLessThanOrEqual(BAY_X[bay] + BAY_W);
    }
  });

  test.each(BAY_KINDS)('a floor with a %s bay is one tile of palette colors', (kind) => {
    for (const bays of [[kind, 'open'], ['open', kind], [kind, kind]] as [BayKind, BayKind][]) {
      for (const sprite of [towerBack({ bays }), towerBack({ bays, sisal: 1 }), towerFront({ bays }), towerFront({ bays }, { bay: 0, cat: 'coconut' })]) {
        if (!sprite) continue;
        expect([sprite.width, sprite.height]).toEqual([TOWER_WIDTH, FLOOR_HEIGHT]);
        for (const ch of sprite.pixels) if (ch !== null) expect(PALETTE[ch]).toBeDefined();
      }
    }
  });

  test('floors stack without a seam: every tile has the same posts at its top edge and the same board', () => {
    const plain = towerBack({ bays: ['open', 'open'] });
    for (const kind of BAY_KINDS) {
      for (const sisal of [undefined, 0, 1, 2] as const) {
        const tile = towerBack({ bays: [kind, kind], sisal });
        expect(row(tile, 0)).toEqual(row(plain, 0));
        for (let y = BOARD_Y; y < FLOOR_HEIGHT; y++) expect(row(tile, y)).toEqual(row(plain, y));
      }
    }
  });

  test('the top of the tower has no posts sticking out of it', () => {
    const top = towerBack({ bays: ['open', 'open'], top: true });
    expect(top.pixels.slice(0, TOWER_WIDTH * 8).every((ch) => ch === null)).toBe(true);
  });

  test('a bay only draws inside itself, so the two bays never collide', () => {
    for (const kind of BAY_KINDS) {
      const front = towerFront({ bays: [kind, 'open'] });
      if (!front) continue;
      // The side flaps of a box poke a couple of pixels over the posts; nothing reaches the other bay.
      front.pixels.forEach((ch, i) => {
        if (ch !== null) expect(i % TOWER_WIDTH).toBeLessThan(BAY_X[1]);
      });
    }
  });

  test('houses have an opening, and the door is not the window', () => {
    const openPixels = (kind: BayKind) => towerBack({ bays: [kind, 'open'] }).pixels.filter((ch) => ch === '%').length;
    expect(openPixels('door')).toBeGreaterThan(300);
    expect(openPixels('window')).toBeGreaterThan(300);
    expect(towerFront({ bays: ['door', 'open'] })!.pixels.join()).not.toEqual(towerFront({ bays: ['window', 'open'] })!.pixels.join());
  });

  test("Coconut's hammock sags to just above the board, far lower than anyone else's", () => {
    const lowest = (kind: BayKind) => {
      const front = towerFront({ bays: [kind, 'open'] })!;
      const x = BAY_X[0] + BAY_W / 2;
      let y = FLOOR_HEIGHT - 1;
      while (y > 0 && front.pixels[y * TOWER_WIDTH + x] === null) y--;
      return y;
    };
    expect(lowest('heavy-hammock')).toBe(BOARD_Y - 1);
    expect(lowest('hammock')).toBeLessThan(BOARD_Y - 6);
  });

  test('a cat in a hammock, a box or on a shelf has its paws over the edge', () => {
    for (const kind of ['hammock', 'box', 'shelf'] as const) {
      const bare = towerFront({ bays: ['open', kind] });
      const held = towerFront({ bays: ['open', kind] }, { bay: 1, cat: 'fig' })!;
      expect(held.pixels.join()).not.toEqual(bare?.pixels.join());
    }
  });

  test('the small pieces draw', () => {
    expect(towerRip().pixels.some((ch) => ch !== null)).toBe(true);
    expect(towerPompom().height).toBeLessThan(BOARD_Y);
  });
});

describe('cats on the tower', () => {
  test.each(TOWER_CATS)('%s has a head, a dangling body and a scratching pose', (cat) => {
    expect(composeTowerHead(cat).height).toBe(21);
    const body = composeHangingBody(cat);
    expect(body.height).toBe(HANG_BODY_HEIGHT);
    // Hung from the shelf, the back feet stay clear of the board.
    expect(HANG_BODY_Y + spriteBottom(body)).toBeLessThan(BOARD_Y);
    // Scratching has three frames. Only the front legs move: from the shoulders down every frame is the same.
    const frames = SCRATCH_FRAMES.map((frame) => composeScratching(cat, frame));
    expect(new Set(frames.map((frame) => frame.pixels.join())).size).toBe(3);
    const lower = (sprite: (typeof frames)[number]) => sprite.pixels.slice(sprite.width * 23).join();
    expect(new Set(frames.map(lower)).size).toBe(1);
    for (const sprite of frames) {
      expect(spriteBottom(sprite)).toBe(sprite.height - 1);
      for (const ch of sprite.pixels) if (ch !== null) expect(PALETTE[ch]).toBeDefined();
      // Tall and narrow: a stretch, not a sit.
      const top = sprite.pixels.findIndex((ch) => ch !== null) / sprite.width;
      expect(sprite.height - Math.floor(top)).toBeGreaterThan(30);
    }
  });

  test('faces change, and the cats do not all look alike', () => {
    expect(composeTowerHead('fig', { reaction: 'blissful' }).pixels.join()).not.toEqual(composeTowerHead('fig').pixels.join());
    expect(new Set(TOWER_CATS.map((cat) => composeHangingBody(cat).pixels.join())).size).toBe(TOWER_CATS.length);
  });

  test('Coconut is the widest one hanging', () => {
    const widthOf = (cat: (typeof TOWER_CATS)[number]) => {
      const sprite = composeHangingBody(cat);
      let widest = 0;
      for (let y = 0; y < sprite.height - 6; y++) {
        const xs = Array.from({ length: sprite.width }, (_, x) => x).filter((x) => sprite.pixels[y * sprite.width + x] !== null);
        if (xs.length > 0) widest = Math.max(widest, xs[xs.length - 1]! - xs[0]!);
      }
      return widest;
    };
    expect(widthOf('coconut')).toBeGreaterThan(widthOf('blueberry') + 6);
  });
});
