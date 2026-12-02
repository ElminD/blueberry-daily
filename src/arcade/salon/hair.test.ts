import { describe, expect, test } from 'vitest';
import { PALETTE } from '../../sprites/palette';
import { ALL_SALON_GRIDS, STYLER_HEIGHT, STYLER_WIDTH, composeStyler } from './art';
import { DEFAULT_CLIENTS, FAMILY_CLIENTS, clientFace, pickClient } from './clients';
import { CAT_X, CAT_Y, LENGTH_TOP, PORTRAIT_SIZE, WIG_SHADES, composePortrait, composeWigSwatch, describeHair, mainFinish } from './hair';
import { ATTACHMENTS, HAIR_STYLES, WIG_COLORS, makeRng, newWig, type ClientMood, type Finish, type Hair } from './rules';

const FINISHES: readonly Finish[] = ['raw', 'wet', 'dry', 'limp', 'frizz', ...HAIR_STYLES];
const wig = (over: Partial<Hair> = {}, finish: Finish = 'sleek', length = 21, sections = 2): Hair => ({
  color: 'pink',
  sections: Array.from({ length: sections }, () => ({ length, finish, perfect: true, redos: 0 })),
  bangs: null,
  ponytail: false,
  ...over,
});
const cat = FAMILY_CLIENTS[0]!.sprite;
const at = (sprite: { width: number; pixels: readonly (string | null)[] }, x: number, y: number) => sprite.pixels[y * sprite.width + x];
const count = (sprite: { pixels: readonly (string | null)[] }) => sprite.pixels.filter((p) => p !== null).length;

describe('wig colors', () => {
  test('every wig color is drawn in characters the shared palette has', () => {
    for (const color of WIG_COLORS) {
      for (const ch of Object.values(WIG_SHADES[color])) expect(PALETTE[ch], `${color} uses "${ch}"`).toBeDefined();
    }
  });
});

describe('the portrait', () => {
  test('every color, finish, lock count and extra composes into palette characters', () => {
    for (const color of WIG_COLORS) {
      for (const finish of FINISHES) {
        for (const sections of [2, 4, 6]) {
          for (const extra of [{}, { bangs: 5 }, { ponytail: true }, { lather: 1 }]) {
            const sprite = composePortrait({ cat, hair: wig({ color, ...extra }, finish, 27, sections) });
            expect(sprite.width).toBe(PORTRAIT_SIZE);
            expect(sprite.pixels).toHaveLength(PORTRAIT_SIZE * PORTRAIT_SIZE);
            expect(sprite.pixels.filter((ch) => ch !== null && PALETTE[ch] === undefined)).toEqual([]);
          }
        }
      }
    }
  });

  test('with no wig it is just the cat, moved into place', () => {
    const bare = composePortrait({ cat });
    expect(count(bare)).toBe(count(cat));
    expect(at(bare, CAT_X + 7, CAT_Y)).toBe(at(cat, 7, 0));
  });

  test('the ears poke through the wig and the eyes stay clear', () => {
    const sprite = composePortrait({ cat, hair: wig() });
    // Ear tips, at head x=7 and x=24 on the top row.
    expect(at(sprite, CAT_X + 7, CAT_Y)).toBe(at(cat, 7, 0));
    expect(at(sprite, CAT_X + 24, CAT_Y)).toBe(at(cat, 24, 0));
    // The eyes sit at head x=8 to 23, y=6 to 14.
    for (let y = 7; y <= 14; y++) for (let x = 8; x <= 23; x++) expect(at(sprite, CAT_X + x, CAT_Y + y)).toBe(at(cat, x, y));
  });

  test('a longer wig reaches further down, and a cut one stops where its length says', () => {
    const shades = Object.values(WIG_SHADES.pink);
    const bottom = (hair: Hair) => {
      const sprite = composePortrait({ hair });
      let last = 0;
      for (let y = 0; y < PORTRAIT_SIZE; y++) if (shades.includes(at(sprite, 5, y) ?? '')) last = y;
      return last;
    };
    expect(bottom(wig({}, 'sleek', 14))).toBe(LENGTH_TOP + 14);
    expect(bottom(wig({}, 'sleek', 27))).toBe(LENGTH_TOP + 27);
  });

  test('each lock is drawn at its own length', () => {
    const even = composePortrait({ hair: wig({}, 'sleek', 21, 4) });
    const hair = wig({}, 'sleek', 21, 4);
    const uneven = composePortrait({ hair: { ...hair, sections: hair.sections.map((s, i) => (i === 0 ? { ...s, length: 8 } : s)) } });
    expect(count(uneven)).toBeLessThan(count(even));
    // Only the far left lock changed: the right half is the same picture.
    for (let y = 0; y < PORTRAIT_SIZE; y++) for (let x = 24; x < PORTRAIT_SIZE; x++) expect(at(uneven, x, y)).toBe(at(even, x, y));
  });

  test('every finish looks different', () => {
    const pictures = FINISHES.map((finish) => composePortrait({ cat, hair: wig({}, finish) }).pixels.join(''));
    expect(new Set(pictures).size).toBe(FINISHES.length);
  });

  test('bangs, a ponytail and lather each change the picture', () => {
    const plain = composePortrait({ cat, hair: wig() }).pixels.join('');
    for (const extra of [{ bangs: 3 }, { ponytail: true }, { lather: 0.5 }]) {
      expect(composePortrait({ cat, hair: wig(extra) }).pixels.join('')).not.toBe(plain);
    }
    // Long bangs cover the eyes: that is the joke.
    const fringe = composePortrait({ cat, hair: wig({ bangs: 7 }) });
    expect(at(fringe, CAT_X + 10, CAT_Y + 9)).not.toBe(at(cat, 10, 9));
  });

  test('a shelf swatch is a cropped wig with nothing but hair', () => {
    const swatch = composeWigSwatch('blue');
    expect(swatch.pixels).toHaveLength(swatch.width * swatch.height);
    expect(count(swatch)).toBeGreaterThan(100);
  });

  test('hair is described for screen readers', () => {
    expect(describeHair(null)).toBe('no wig yet');
    expect(describeHair(newWig('pink', 2, true))).toBe('a dusty, overgrown pink wig with bangs');
    expect(describeHair(wig({ ponytail: true }, 'curls'))).toBe('a curly pink wig in a high ponytail');
    expect(mainFinish(wig({}, 'waves', 21, 4))).toBe('waves');
  });
});

describe('clients', () => {
  test('the family comes first, in order, on the shared 32 by 32 canvas', () => {
    expect(DEFAULT_CLIENTS.slice(0, 3).map((c) => c.name)).toEqual(['Blueberry', 'Coconut', 'Fig']);
    for (const client of DEFAULT_CLIENTS) {
      expect(client.sprite.width).toBe(32);
      expect(client.sprite.height).toBe(32);
      expect(client.label).toContain(client.name);
    }
    const rng = makeRng(1);
    expect([0, 1, 2].map((i) => pickClient(rng, DEFAULT_CLIENTS, i, i === 0 ? null : i - 1))).toEqual([0, 1, 2]);
  });

  test('after the family, anyone but the cat who just left', () => {
    const rng = makeRng(6);
    let previous = 2;
    const seen = new Set<number>();
    for (let i = 3; i < 200; i++) {
      const next = pickClient(rng, DEFAULT_CLIENTS, i, previous);
      expect(next).not.toBe(previous);
      expect(DEFAULT_CLIENTS[next]).toBeDefined();
      seen.add(next);
      previous = next;
    }
    expect(seen.size).toBe(DEFAULT_CLIENTS.length);
    expect(pickClient(rng, [DEFAULT_CLIENTS[0]!], 9, 0)).toBe(0);
  });

  test('a client with no extra faces falls back to its one sprite', () => {
    const guest = { name: 'Guest', label: 'Guest, a generated cat', sprite: cat };
    for (const mood of ['calm', 'happy', 'thrilled', 'shocked', 'unimpressed'] as ClientMood[]) expect(clientFace(guest, mood)).toBe(cat);
    expect(clientFace(FAMILY_CLIENTS[0]!, 'shocked')).not.toBe(cat);
  });
});

describe('salon art', () => {
  test.each(Object.entries(ALL_SALON_GRIDS))('%s is a rectangle of palette characters', (_name, grid) => {
    for (const row of grid) {
      expect(row).toHaveLength(grid[0]!.length);
      for (const ch of row) if (ch !== '.') expect(PALETTE[ch], `"${ch}"`).toBeDefined();
    }
  });

  test('the styler is the same size with every attachment, and each looks different', () => {
    const sprites = ATTACHMENTS.map(composeStyler);
    for (const sprite of sprites) {
      expect(sprite.width).toBe(STYLER_WIDTH);
      expect(sprite.height).toBe(STYLER_HEIGHT);
    }
    expect(new Set(sprites.map((s) => s.pixels.join(''))).size).toBe(ATTACHMENTS.length);
  });

  test('the styler is pink', () => {
    const pinks = composeStyler('wide-barrel').pixels.filter((ch) => ch === 'h' || ch === 'i' || ch === 'j').length;
    expect(pinks).toBeGreaterThan(60);
  });
});
