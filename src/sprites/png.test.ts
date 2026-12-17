// @vitest-environment node
import { inflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { composeCoconut } from './coconut';
import { composeLayers, toRgba, type ComposedSprite } from './compose';
import { pngUrl, toPng } from './png';
import { TOWER_CATS, composeScratching, towerBack } from './tower';

/** Reads back a PNG of the one kind toPng writes, into RGBA. */
function decode(png: Uint8Array) {
  const bytes = Buffer.from(png);
  const chunks = new Map<string, Buffer>();
  for (let at = 8; at < bytes.length; ) {
    const length = bytes.readUInt32BE(at);
    chunks.set(bytes.toString('latin1', at + 4, at + 8), bytes.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const header = chunks.get('IHDR')!;
  const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const [palette, alpha] = [chunks.get('PLTE')!, chunks.get('tRNS')!];
  // inflateSync checks the checksum too.
  const rows = inflateSync(chunks.get('IDAT')!);
  const data: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const color = rows[y * (width + 1) + 1 + x]!;
      data.push(...palette.subarray(color * 3, color * 3 + 3), alpha[color] ?? 255);
    }
  }
  return { width, height, data };
}

describe('sprites as PNGs', () => {
  test.each<[string, ComposedSprite]>([
    ['a cat', composeCoconut({ pose: 'sit', toy: 'red' })],
    ['a floor of the tower', towerBack({ bays: ['door', 'hammock'], sisal: 1 })],
    ...TOWER_CATS.map((cat): [string, ComposedSprite] => [`${cat} scratching`, composeScratching(cat, 1)]),
    ['plain hex colors', { width: 2, height: 1, pixels: ['#102030', null] }],
  ])('%s comes out pixel for pixel', (_name, sprite) => {
    const { width, height, data } = decode(toPng(sprite));
    expect([width, height]).toEqual([sprite.width, sprite.height]);
    expect(data).toEqual([...toRgba(sprite).data]);
  });

  test('a sprite longer than one stored block survives', () => {
    const sprite: ComposedSprite = { width: 300, height: 300, pixels: Array.from({ length: 90_000 }, (_, i) => (i % 7 ? 'K' : null)) };
    expect(decode(toPng(sprite)).data).toEqual([...toRgba(sprite).data]);
  });

  test('the address is worked out once per sprite', () => {
    const sprite = composeLayers(1, 1, [{ grid: ['K'] }]);
    expect(pngUrl(sprite)).toMatch(/^data:image\/png;base64,iVBOR/);
    expect(pngUrl(sprite)).toBe(pngUrl(sprite));
  });
});
