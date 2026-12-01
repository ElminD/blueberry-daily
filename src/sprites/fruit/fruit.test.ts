import { describe, expect, test } from 'vitest';
import { BASE_CHARS, PALETTE } from '../palette';
import { backdropFor } from '../backdrop';
import { composeLayers } from '../compose';
import { ALL_FRUIT_GRIDS, FRUIT_NAMES, composeFruit, fruitDefinition } from '.';
import { PATTERN_HEIGHT, PATTERN_PLACEMENTS, PATTERN_WIDTH, buildPagePattern, tint } from './pattern';
import pagePatternFile from './page-pattern.svg?raw';

const FRUIT_CHARS = new Set(['Q', 'U', 'u', 'V', 'H', 'F', 'f', 'X', 'Y', 'y', 'Z', 'J', 'W', 'c', 'b', 's', 'v', 'x', 'z', 'k']);

describe('fruit grids', () => {
  test.each(Object.entries(ALL_FRUIT_GRIDS))('%s is a rectangle of palette characters', (_name, grid) => {
    const width = grid[0]!.length;
    for (const row of grid) expect(row).toHaveLength(width);
    for (const ch of grid.join('')) expect(BASE_CHARS.has(ch)).toBe(true);
  });

  test.each(FRUIT_NAMES)('%s is 12 to 16 pixels a side and uses only fruit colors', (name) => {
    const { width, height } = fruitDefinition(name);
    for (const side of [width, height]) {
      expect(side).toBeGreaterThanOrEqual(12);
      expect(side).toBeLessThanOrEqual(16);
    }
    const sprite = composeFruit(name);
    expect(sprite.pixels).toHaveLength(width * height);
    const used = new Set(sprite.pixels.filter((ch): ch is string => ch !== null));
    expect(used.size).toBeGreaterThan(3);
    for (const ch of used) expect(FRUIT_CHARS.has(ch)).toBe(true);
  });

  test.each(FRUIT_NAMES)('every layer of %s fits on its canvas', (name) => {
    const { width, height, layers } = fruitDefinition(name);
    for (const layer of layers) {
      expect((layer.y ?? 0) + layer.grid.length).toBeLessThanOrEqual(height);
      for (const row of layer.grid) expect((layer.x ?? 0) + row.length).toBeLessThanOrEqual(width);
    }
  });

  test('the fruit palette colors are all defined', () => {
    for (const ch of FRUIT_CHARS) expect(PALETTE[ch]).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('page pattern', () => {
  test('page-pattern.svg is up to date (run node scripts/sprites/page-pattern.mjs)', () => {
    expect(pagePatternFile.trim()).toBe(buildPagePattern());
  });

  test('every fruit sits wholly inside the tile, so the repeat has no cut edges', () => {
    for (const { name, x, y } of PATTERN_PLACEMENTS) {
      const { width, height } = fruitDefinition(name);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(PATTERN_WIDTH);
      expect(y + height).toBeLessThanOrEqual(PATTERN_HEIGHT);
    }
  });

  test('tints mix a color into the base', () => {
    expect(tint('#000000', { base: '#ffffff', strength: 0.5 })).toBe('#808080');
    expect(tint('#123456', { base: '#ffffff', strength: 1 })).toBe('#123456');
  });
});

describe('backdrop', () => {
  test('is an ellipse around the visible pixels, with a margin', () => {
    const sprite = composeLayers(4, 4, [{ grid: ['....', '.KK.', '.KK.', '....'] }]);
    const backdrop = backdropFor(sprite, 1);
    expect(backdrop.width).toBe(6);
    expect(backdrop.height).toBe(6);
    // Covers the sprite's pixels (at 2,2 to 3,3 in backdrop coordinates) and nothing in the far corners.
    const filled = (x: number, y: number) => backdrop.runs.some((r) => r.y === y && x >= r.x && x < r.x + r.length);
    for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3]] as const) expect(filled(x, y)).toBe(true);
    expect(filled(0, 0)).toBe(false);
    expect(filled(5, 5)).toBe(false);
  });
});
