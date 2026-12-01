import { describe, expect, test } from 'vitest';
import { composeBlueberry, REACTION_NAMES } from '../sprites';
import { OVERLAY_CHARS } from '../sprites/palette';
import { composeHost, HOST_HEIGHT, HOST_STAND, HOST_STAND_WIDTH, HOST_STAND_Y, HOST_X, hostLabel } from './host-stand';

describe('host stand', () => {
  test('is a full-width grid of palette characters', () => {
    for (const row of HOST_STAND) expect(row).toHaveLength(HOST_STAND_WIDTH);
    expect([...HOST_STAND.join('')].filter((ch) => !OVERLAY_CHARS.has(ch))).toEqual([]);
  });

  test('has no holes: every row is filled from its first to its last pixel', () => {
    for (const row of HOST_STAND) expect(row.trim().replace(/^\.+|\.+$/g, '')).not.toContain('.');
  });

  test.each(REACTION_NAMES)('Blueberry shows above the stand with the %s face, and only the stand below it', (reaction) => {
    const host = composeHost(reaction);
    const alone = composeBlueberry({ pose: 'sit', reaction, outfit: 'tie' });
    expect(host.width).toBe(HOST_STAND_WIDTH);
    expect(host.height).toBe(HOST_HEIGHT);
    for (let y = 0; y < HOST_STAND_Y; y++) {
      for (let x = 0; x < alone.width; x++) {
        expect(host.pixels[y * host.width + x + HOST_X]).toBe(alone.pixels[y * alone.width + x]);
      }
    }
    for (let y = HOST_STAND_Y; y < HOST_HEIGHT; y++) {
      for (let x = 0; x < host.width; x++) {
        const stand = HOST_STAND[y - HOST_STAND_Y]![x]!;
        expect(host.pixels[y * host.width + x]).toBe(stand === '.' ? null : stand);
      }
    }
  });

  test('the tie knot shows above the desk top', () => {
    const host = composeHost('calm');
    const row = host.pixels.slice(21 * host.width, 22 * host.width);
    expect(row).toContain('N');
  });

  test('the label says he is behind his stand, in his tie', () => {
    expect(hostLabel('wide-eyed')).toBe('Blueberry sitting, wide-eyed, wearing a navy tie, behind his host stand');
  });
});
