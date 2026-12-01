import { describe, expect, test } from 'vitest';
import { BASE_CHARS, OVERLAY_CHARS } from '../palette';
import { ALL_FIG_GRIDS, FIG_OUTFIT_NAMES, FIG_POSE_NAMES, FIG_REACTION_NAMES, FIG_SPRITE_SIZE, allFigVariations, composeButterfly, composeFig, figLabel, figLayers } from '.';

const badChars = (grid: readonly string[], allowed: ReadonlySet<string>) => [...grid.join('')].filter((ch) => !allowed.has(ch));
const count = (pixels: readonly (string | null)[], chars: string) => pixels.filter((p) => p !== null && chars.includes(p)).length;

describe('Fig grids', () => {
  test.each(Object.entries(ALL_FIG_GRIDS.base))('%s is a full-width grid of palette characters', (_name, grid) => {
    expect(grid.length).toBeLessThanOrEqual(FIG_SPRITE_SIZE);
    for (const row of grid) expect(row).toHaveLength(FIG_SPRITE_SIZE);
    expect(badChars(grid, BASE_CHARS)).toEqual([]);
  });

  test.each(Object.entries(ALL_FIG_GRIDS.overlay))('%s only uses palette characters', (_name, grid) => {
    expect(badChars(grid, OVERLAY_CHARS)).toEqual([]);
  });

  test('every layer of every variation fits on the canvas', () => {
    for (const variation of allFigVariations()) {
      for (const layer of figLayers(variation)) {
        expect((layer.y ?? 0) + layer.grid.length).toBeLessThanOrEqual(FIG_SPRITE_SIZE);
        for (const row of layer.grid) expect((layer.x ?? 0) + row.length).toBeLessThanOrEqual(FIG_SPRITE_SIZE);
      }
    }
  });
});

describe('composing Fig', () => {
  test.each(FIG_POSE_NAMES)('pose %s composes with every face', (pose) => {
    for (const reaction of FIG_REACTION_NAMES) expect(composeFig({ pose, reaction }).pixels).toHaveLength(FIG_SPRITE_SIZE * FIG_SPRITE_SIZE);
  });

  test('she is a dilute tortie: mostly blue-grey with cream, and none of the tabby brown or ginger', () => {
    const pixels = composeFig({ pose: 'sit' }).pixels;
    expect(count(pixels, '123')).toBeGreaterThan(count(pixels, '45'));
    expect(count(pixels, '45')).toBeGreaterThan(30);
    // (The small shadow under each eye is shared with Blueberry's face and is not counted.)
    expect(count(pixels, 'Ggod')).toBe(0);
  });

  test.each(FIG_OUTFIT_NAMES)('her %s changes her look but not her eyes', (outfit) => {
    const plain = composeFig({ pose: 'sit' }).pixels;
    const dressed = composeFig({ pose: 'sit', outfit }).pixels;
    expect(dressed.join()).not.toEqual(plain.join());
    for (let y = 8; y <= 14; y++) for (let x = 8; x <= 23; x++) expect(dressed[y * 32 + x]).toBe(plain[y * 32 + x]);
  });

  test('her harness is blue and magenta, with her blue cord running down to the floor and off to the side', () => {
    const pixels = composeFig({ pose: 'sit', outfit: 'harness' }).pixels;
    // The cord reaches the bottom row and the right edge.
    expect('US').toContain(pixels[31 * 32 + 31] ?? '');
    expect(count(pixels.slice(26 * 32), 'US')).toBeGreaterThanOrEqual(8);
    expect(count(pixels, '7')).toBeGreaterThan(20);
    expect(count(pixels.slice(21 * 32), 'S')).toBeGreaterThan(5);
  });

  test('labels, the butterfly, and combinations that are not drawn', () => {
    expect(figLabel()).toBe('Fig sitting, calm');
    expect(figLabel({ outfit: 'harness' })).toBe('Fig sitting, calm, wearing her blue and magenta harness');
    expect(composeButterfly()).toMatchObject({ width: 7, height: 5 });
    expect(() => composeFig({ pose: 'loaf', outfit: 'pumpkin' })).toThrow();
  });
});
