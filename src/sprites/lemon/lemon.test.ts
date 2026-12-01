import { describe, expect, test } from 'vitest';
import { BASE_CHARS, OVERLAY_CHARS } from '../palette';
import {
  ALL_LEMON_GRIDS,
  LEMON_OUTFIT_NAMES,
  LEMON_POSE_NAMES,
  LEMON_SPRITE_SIZE,
  allLemonVariations,
  composeLemon,
  lemonLabel,
  lemonLayers,
  lemonOutfitsFor,
  lemonReactionsFor,
} from '.';

const badChars = (grid: readonly string[], allowed: ReadonlySet<string>) => [...grid.join('')].filter((ch) => !allowed.has(ch));

describe('Lemon grids', () => {
  test.each(Object.entries(ALL_LEMON_GRIDS.base))('%s is a full-width grid of palette characters', (_name, grid) => {
    expect(grid.length).toBeLessThanOrEqual(LEMON_SPRITE_SIZE);
    for (const row of grid) expect(row).toHaveLength(LEMON_SPRITE_SIZE);
    expect(badChars(grid, BASE_CHARS)).toEqual([]);
  });

  test.each(Object.entries(ALL_LEMON_GRIDS.overlay))('%s only uses palette characters', (_name, grid) => {
    expect(badChars(grid, OVERLAY_CHARS)).toEqual([]);
  });

  test('every layer of every variation fits on the canvas', () => {
    for (const variation of allLemonVariations()) {
      for (const layer of lemonLayers(variation)) {
        expect((layer.y ?? 0) + layer.grid.length).toBeLessThanOrEqual(LEMON_SPRITE_SIZE);
        for (const row of layer.grid) expect((layer.x ?? 0) + row.length).toBeLessThanOrEqual(LEMON_SPRITE_SIZE);
      }
    }
  });
});

describe('composing Lemon', () => {
  test.each(LEMON_POSE_NAMES)('pose %s composes with every reaction it accepts', (pose) => {
    expect(composeLemon({ pose }).pixels).toHaveLength(LEMON_SPRITE_SIZE * LEMON_SPRITE_SIZE);
    for (const reaction of lemonReactionsFor(pose)) composeLemon({ pose, reaction });
  });

  test('she is a tortoiseshell: mostly dark coat with ginger, and not Blueberry', () => {
    const pixels = composeLemon({ pose: 'sit' }).pixels.filter((p) => p !== null);
    const share = (chars: string) => pixels.filter((p) => chars.includes(p!)).length / pixels.length;
    expect(share('mM')).toBeGreaterThan(share('god'));
    expect(share('god')).toBeGreaterThan(0.1);
    expect(share('GT')).toBe(0);
  });

  test("her face is split: ginger on the viewer's left of the nose, black on the right", () => {
    const { pixels, width } = composeLemon({ pose: 'sit' });
    const row = (y: number) => pixels.slice(y * width, (y + 1) * width);
    const cheeks = [9, 10, 11, 12].flatMap((y) => row(y));
    const left = cheeks.filter((_, i) => i % width >= 4 && i % width <= 7);
    const right = cheeks.filter((_, i) => i % width >= 24 && i % width <= 27);
    expect(left.filter((p) => p === 'g' || p === 'd').length).toBeGreaterThan(left.length / 2);
    expect(right.filter((p) => p === 'm' || p === 'M').length).toBe(right.length);
  });

  test('labels and combinations that are not drawn', () => {
    expect(lemonLabel()).toBe('Lemon sitting, calm');
    expect(lemonLabel({ pose: 'sleep-curled' })).toBe('Lemon curled up asleep');
    expect(() => composeLemon({ pose: 'sleep-curled', reaction: 'calm' })).toThrow();
  });

  test.each(LEMON_OUTFIT_NAMES)('she can sit in her %s, which changes her look but not her face', (outfit) => {
    const plain = composeLemon({ pose: 'sit' }).pixels;
    const dressed = composeLemon({ pose: 'sit', outfit }).pixels;
    expect(dressed.join()).not.toEqual(plain.join());
    // The eyes (rows 7 to 13, columns 8 to 23) stay as they are.
    for (let y = 7; y <= 13; y++) {
      for (let x = 8; x <= 23; x++) expect(dressed[y * 32 + x]).toBe(plain[y * 32 + x]);
    }
  });

  test('outfits only go with sitting', () => {
    expect(lemonOutfitsFor('sit')).toEqual(LEMON_OUTFIT_NAMES);
    expect(lemonOutfitsFor('loaf')).toEqual([]);
    expect(() => composeLemon({ pose: 'loaf', outfit: 'bandana' })).toThrow();
    expect(lemonLabel({ outfit: 'cowboy-hat' })).toBe('Lemon sitting, calm, wearing a pink cowboy hat');
  });
});
