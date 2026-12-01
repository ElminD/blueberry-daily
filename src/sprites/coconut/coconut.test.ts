import { describe, expect, test } from 'vitest';
import { composeBlueberry } from '../blueberry';
import { BASE_CHARS, OVERLAY_CHARS } from '../palette';
import {
  ALL_COCONUT_GRIDS,
  COCONUT_POSE_NAMES,
  COCONUT_REACTION_NAMES,
  COCONUT_SPRITE_SIZE,
  allCoconutVariations,
  coconutLabel,
  coconutLayers,
  composeCoconut,
} from '.';

const badChars = (grid: readonly string[], allowed: ReadonlySet<string>) => [...grid.join('')].filter((ch) => !allowed.has(ch));
const count = (pixels: readonly (string | null)[], chars: string) => pixels.filter((p) => p !== null && chars.includes(p)).length;

describe('Coconut grids', () => {
  test.each(Object.entries(ALL_COCONUT_GRIDS.base))('%s is a full-width grid of palette characters', (_name, grid) => {
    expect(grid.length).toBeLessThanOrEqual(COCONUT_SPRITE_SIZE);
    for (const row of grid) expect(row).toHaveLength(COCONUT_SPRITE_SIZE);
    expect(badChars(grid, BASE_CHARS)).toEqual([]);
  });

  test.each(Object.entries(ALL_COCONUT_GRIDS.overlay))('%s only uses palette characters', (_name, grid) => {
    expect(badChars(grid, OVERLAY_CHARS)).toEqual([]);
  });

  test('every layer of every variation fits on the canvas', () => {
    for (const variation of allCoconutVariations()) {
      for (const layer of coconutLayers(variation)) {
        expect((layer.y ?? 0) + layer.grid.length).toBeLessThanOrEqual(COCONUT_SPRITE_SIZE);
        for (const row of layer.grid) expect((layer.x ?? 0) + row.length).toBeLessThanOrEqual(COCONUT_SPRITE_SIZE);
      }
    }
  });
});

describe('composing Coconut', () => {
  test.each(COCONUT_POSE_NAMES)('pose %s composes with every face', (pose) => {
    for (const reaction of COCONUT_REACTION_NAMES) {
      expect(composeCoconut({ pose, reaction }).pixels).toHaveLength(COCONUT_SPRITE_SIZE * COCONUT_SPRITE_SIZE);
    }
  });

  test('she is a torbie: tabby stripes like Blueberry, plus ginger he does not have', () => {
    const coconut = composeCoconut({ pose: 'sit' }).pixels;
    const blueberry = composeBlueberry({ pose: 'sit' }).pixels;
    expect(count(coconut, 'D')).toBeGreaterThan(40);
    expect(count(coconut, 'god')).toBeGreaterThan(40);
    expect(count(blueberry, 'god')).toBe(0);
  });

  test('her toy goes in her mouth and her hat on her head, without touching her eyes', () => {
    const plain = composeCoconut({ pose: 'sit' }).pixels;
    const dressed = composeCoconut({ pose: 'sit', hat: true, toy: 'red' }).pixels;
    const row = (pixels: readonly (string | null)[], y: number) => pixels.slice(y * 32, (y + 1) * 32).join('');
    // The toy: red and white across rows 17 and 18.
    expect(row(dressed, 17)).toContain('RWRW');
    expect(row(dressed, 18)).toContain('WRWR');
    // The hat: pink on the top rows.
    expect(count(dressed.slice(0, 7 * 32), 'h')).toBeGreaterThan(20);
    // Eyes (rows 8 to 14) are as they were.
    for (let y = 8; y <= 14; y++) expect(row(dressed, y)).toBe(row(plain, y));
    expect(row(composeCoconut({ pose: 'sit', toy: 'orange' }).pixels, 17)).toContain('OZOZ');
  });

  test('labels, and combinations that are not drawn', () => {
    expect(coconutLabel()).toBe('Coconut sitting, calm');
    expect(coconutLabel({ hat: true, toy: 'orange' })).toBe('Coconut sitting, calm, in a pink cowboy hat, carrying her orange finger trap');
    expect(() => composeCoconut({ pose: 'loaf', hat: true })).toThrow();
  });
});
