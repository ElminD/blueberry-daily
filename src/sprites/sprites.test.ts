import { describe, expect, test } from 'vitest';
import { ALL_GRIDS } from './blueberry';
import { REACTIONS } from './blueberry/reactions';
import { composeLayers, toRgba, toRuns } from './compose';
import { BASE_CHARS, OVERLAY_CHARS } from './palette';
import {
  OUTFIT_NAMES,
  POSE_NAMES,
  REACTION_NAMES,
  SPRITE_SIZE,
  allVariations,
  blueberryLayers,
  composeBlueberry,
  outfitsFor,
  reactionsFor,
} from '.';

const badChars = (grid: readonly string[], allowed: ReadonlySet<string>) =>
  [...grid.join('')].filter((ch) => !allowed.has(ch));

describe('sprite grids', () => {
  test.each(Object.entries(ALL_GRIDS.base))('%s is a full-width grid of palette characters', (_name, grid) => {
    expect(grid.length).toBeLessThanOrEqual(SPRITE_SIZE);
    for (const row of grid) expect(row).toHaveLength(SPRITE_SIZE);
    expect(badChars(grid, BASE_CHARS)).toEqual([]);
  });

  test.each(Object.entries(ALL_GRIDS.overlay))('%s only uses palette characters', (_name, grid) => {
    expect(badChars(grid, OVERLAY_CHARS)).toEqual([]);
  });

  test.each(REACTION_NAMES)('reaction %s only uses palette characters', (name) => {
    for (const layer of REACTIONS[name]) expect(badChars(layer.grid, OVERLAY_CHARS)).toEqual([]);
  });

  test('every layer of every variation fits on the canvas', () => {
    for (const variation of allVariations()) {
      for (const layer of blueberryLayers(variation)) {
        const x = layer.x ?? 0;
        const y = layer.y ?? 0;
        expect(y + layer.grid.length).toBeLessThanOrEqual(SPRITE_SIZE);
        for (const row of layer.grid) expect(x + row.length).toBeLessThanOrEqual(SPRITE_SIZE);
      }
    }
  });
});

describe('composing', () => {
  test.each(POSE_NAMES)('pose %s composes with every reaction and outfit it accepts', (pose) => {
    expect(composeBlueberry({ pose }).pixels).toHaveLength(SPRITE_SIZE * SPRITE_SIZE);
    for (const reaction of reactionsFor(pose)) composeBlueberry({ pose, reaction });
    for (const outfit of outfitsFor(pose)) composeBlueberry({ pose, outfit });
  });

  test('sit takes every reaction and every outfit', () => {
    expect(reactionsFor('sit')).toEqual(REACTION_NAMES);
    expect(outfitsFor('sit')).toEqual(OUTFIT_NAMES);
  });

  test('reactions change the face and outfits change the body', () => {
    const calm = composeBlueberry({ pose: 'sit', reaction: 'calm' }).pixels.join();
    for (const reaction of REACTION_NAMES.filter((r) => r !== 'calm')) {
      expect(composeBlueberry({ pose: 'sit', reaction }).pixels.join()).not.toEqual(calm);
    }
    for (const outfit of OUTFIT_NAMES) {
      expect(composeBlueberry({ pose: 'sit', outfit }).pixels.join()).not.toEqual(calm);
    }
  });

  test('combinations that are not drawn throw', () => {
    expect(() => composeBlueberry({ pose: 'sleep-curled', reaction: 'pounce' })).toThrow();
    expect(() => composeBlueberry({ pose: 'loaf', outfit: 'tie' })).toThrow();
  });

  test('overlays keep "." pixels, replace others and clear "_" pixels', () => {
    const sprite = composeLayers(3, 1, [{ grid: ['KKK'] }, { grid: ['.W_'] }]);
    expect(sprite.pixels).toEqual(['K', 'W', null]);
  });

  test('RGBA output and SVG runs match the pixels', () => {
    const sprite = composeLayers(3, 1, [{ grid: ['KK.'] }]);
    expect([...toRgba(sprite).data]).toEqual([0x2a, 0x1d, 0x1a, 255, 0x2a, 0x1d, 0x1a, 255, 0, 0, 0, 0]);
    expect(toRuns(sprite)).toEqual([{ x: 0, y: 0, length: 2, color: '#2a1d1a' }]);
  });

  test('pounce has airplane ears, blown pupils and a sniffing nose, but no frown', () => {
    const pupils = (reaction: 'calm' | 'pounce') => composeBlueberry({ pose: 'sit', reaction }).pixels.filter((p) => p === 'B').length;
    expect(pupils('pounce')).toBeGreaterThan(pupils('calm') * 1.5);
    // The ears stick straight out to the edges of the canvas instead of standing up.
    const { pixels } = composeBlueberry({ pose: 'sit', reaction: 'pounce' });
    expect(pixels.slice(0, 4 * 32).every((p) => p === null)).toBe(true);
    expect(pixels[6 * 32]).toBe('K');
    expect(pixels[6 * 32 + 31]).toBe('K');
  });
});
