import { describe, expect, test } from 'vitest';
import { PALETTE } from '../palette';
import {
  BOARD_Y,
  FLOOR_HEIGHT,
  HANGING_GRIP,
  HANGING_HEIGHT,
  TOWER_CATS,
  TOWER_STRUCTURES,
  TOWER_WIDTH,
  composeHanging,
  composePostPaws,
  composeTowerHead,
  spriteBottom,
  towerBack,
  towerFront,
  towerPompom,
  towerRip,
} from '.';

const row = (sprite: { width: number; pixels: readonly (string | null)[] }, y: number) =>
  sprite.pixels.slice(y * sprite.width, (y + 1) * sprite.width).join(',');

describe('cat tower tiles', () => {
  test.each(TOWER_STRUCTURES)('%s is one floor of palette colors', (structure) => {
    for (const sprite of [towerBack(structure), towerFront(structure), towerFront(structure, 'coconut')]) {
      if (!sprite) continue;
      expect([sprite.width, sprite.height]).toEqual([TOWER_WIDTH, FLOOR_HEIGHT]);
      for (const ch of sprite.pixels) if (ch !== null) expect(PALETTE[ch]).toBeDefined();
    }
  });

  test('floors stack without a seam: every tile has the same posts at its top edge and the same board', () => {
    const plain = towerBack('plain');
    for (const structure of TOWER_STRUCTURES) {
      const tile = towerBack(structure);
      expect(row(tile, 0)).toEqual(row(plain, 0));
      for (let y = BOARD_Y; y < FLOOR_HEIGHT; y++) expect(row(tile, y)).toEqual(row(plain, y));
    }
  });

  test('the top of the tower has no posts sticking out of it', () => {
    expect(towerBack('plain', true).pixels.slice(0, TOWER_WIDTH * 8).every((ch) => ch === null)).toBe(true);
  });

  test("Coconut's hammock sags to just above the board, far lower than anyone else's", () => {
    const lowest = (structure: 'hammock' | 'heavy-hammock') => {
      const front = towerFront(structure)!;
      // The middle column, between the posts.
      const x = TOWER_WIDTH / 2;
      let y = FLOOR_HEIGHT - 1;
      while (y > 0 && front.pixels[y * TOWER_WIDTH + x] === null) y--;
      return y;
    };
    expect(lowest('heavy-hammock')).toBe(BOARD_Y - 1);
    expect(lowest('hammock')).toBeLessThan(BOARD_Y - 4);
  });

  test('a cat in a hammock has its paws over the lip', () => {
    expect(towerFront('hammock', 'fig')!.pixels.join()).not.toEqual(towerFront('hammock')!.pixels.join());
  });

  test('the small pieces draw', () => {
    expect(towerRip().pixels.some((ch) => ch !== null)).toBe(true);
    expect(towerPompom().height).toBeLessThan(BOARD_Y);
  });
});

describe('cats on the tower', () => {
  test.each(TOWER_CATS)('%s has a head, a hanging pose and post paws', (cat) => {
    expect(composeTowerHead(cat).height).toBe(21);
    const hanging = composeHanging(cat);
    expect(hanging.height).toBe(HANGING_HEIGHT);
    // Hung from the board above, the back feet stay clear of the board below.
    expect(spriteBottom(hanging) - HANGING_GRIP).toBeLessThan(BOARD_Y);
    expect(composePostPaws(cat).pixels.some((ch) => ch !== null)).toBe(true);
  });

  test('faces change, and the cats do not all look alike', () => {
    expect(composeTowerHead('fig', { reaction: 'blissful' }).pixels.join()).not.toEqual(composeTowerHead('fig').pixels.join());
    expect(new Set(TOWER_CATS.map((cat) => composeHanging(cat).pixels.join())).size).toBe(TOWER_CATS.length);
  });

  test('Coconut is the widest one hanging', () => {
    const widthOf = (cat: (typeof TOWER_CATS)[number]) => {
      const sprite = composeHanging(cat);
      // Measured below the head, across the belly.
      const y = HANGING_HEIGHT - 9;
      const xs = Array.from({ length: sprite.width }, (_, x) => x).filter((x) => sprite.pixels[y * sprite.width + x] !== null);
      return xs[xs.length - 1]! - xs[0]!;
    };
    expect(widthOf('coconut')).toBeGreaterThan(widthOf('blueberry') + 4);
  });
});
