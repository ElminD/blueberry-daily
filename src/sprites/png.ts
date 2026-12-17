// Turns a composed sprite into a tiny PNG, as a data: address. An SVG sprite is one element per run
// of color, which is fine for a few cats but thousands of elements for something the size of the cat
// tower, more than an old phone can scroll. As an image it is one element, scaled up by the browser.
//
// The file is written by hand, not through a canvas: some browsers add noise to what a canvas gives
// back, and this way it works the same everywhere, tests included. The pixels are stored uncompressed,
// since the biggest sprite is only about 5 KB.
import { pixelColor, type ComposedSprite } from './compose';
import { hexToRgb } from './palette';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: readonly number[]): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: readonly number[]): number {
  let a = 1;
  let b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

const uint32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const uint16le = (n: number) => [n & 0xff, (n >>> 8) & 0xff];

function chunk(type: string, data: readonly number[]): number[] {
  const body = [...type].map((ch) => ch.charCodeAt(0)).concat(data);
  return [...uint32(data.length), ...body, ...uint32(crc32(body))];
}

/** zlib with stored (uncompressed) blocks. */
function store(bytes: readonly number[]): number[] {
  const out = [0x78, 0x01];
  for (let at = 0; at < bytes.length; at += 0xffff) {
    const part = bytes.slice(at, at + 0xffff);
    out.push(at + 0xffff >= bytes.length ? 1 : 0, ...uint16le(part.length), ...uint16le(~part.length & 0xffff));
    for (const byte of part) out.push(byte);
  }
  return [...out, ...uint32(adler32(bytes))];
}

/** The sprite as the bytes of a PNG, one image pixel per sprite pixel. */
export function toPng({ width, height, pixels }: ComposedSprite): Uint8Array {
  // Color 0 is see-through; the sprite's own colors follow in the order they turn up.
  const index = new Map<string, number>();
  const palette = [0, 0, 0];
  const rows: number[] = [];
  for (let y = 0; y < height; y++) {
    rows.push(0); // no filter
    for (let x = 0; x < width; x++) {
      const pixel = pixels[y * width + x] ?? null;
      if (pixel === null) {
        rows.push(0);
        continue;
      }
      let color = index.get(pixel);
      if (color === undefined) {
        color = index.size + 1;
        if (color > 255) throw new Error('A sprite can have at most 255 colors');
        index.set(pixel, color);
        palette.push(...hexToRgb(pixelColor(pixel)));
      }
      rows.push(color);
    }
  }
  return Uint8Array.from([
    ...[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    ...chunk('IHDR', [...uint32(width), ...uint32(height), 8, 3, 0, 0, 0]),
    ...chunk('PLTE', palette),
    ...chunk('tRNS', [0]),
    ...chunk('IDAT', store(rows)),
    ...chunk('IEND', []),
  ]);
}

const urls = new WeakMap<ComposedSprite, string>();

/** The sprite as a data: address for an <img>, worked out once per sprite. */
export function pngUrl(sprite: ComposedSprite): string {
  let url = urls.get(sprite);
  if (url === undefined) {
    let text = '';
    for (const byte of toPng(sprite)) text += String.fromCharCode(byte);
    url = `data:image/png;base64,${btoa(text)}`;
    urls.set(sprite, url);
  }
  return url;
}
