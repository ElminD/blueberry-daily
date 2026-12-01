// Generates the home-screen icons from the existing sprites.
//
//   npm run icons
//
// Each icon is a solid sky-blue square (every pixel has alpha 255, because iOS fills transparent
// areas with black) with a sprite centered on it, scaled up by a whole number so pixels stay
// crisp. Like scripts/sprites/contact-sheet.mjs, this loads the TypeScript sprite code through
// Vite's SSR module loader and encodes PNGs with node:zlib only.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';

const SKY = [0xcf, 0xe8, 0xfb];

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: none
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Smallest box around the non-transparent pixels, so padding is measured from the art itself. */
function trim({ width, height, data }) {
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] === 0) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Draws `sprite` centered on a size x size sky square, using at most `fill` of the width. */
function renderIcon(size, sprite, fill) {
  const box = trim(sprite);
  const scale = Math.max(1, Math.floor((size * fill) / Math.max(box.w, box.h)));
  const left = Math.floor((size - box.w * scale) / 2);
  const top = Math.floor((size - box.h * scale) / 2);
  const out = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    out[i * 4] = SKY[0];
    out[i * 4 + 1] = SKY[1];
    out[i * 4 + 2] = SKY[2];
    out[i * 4 + 3] = 255;
  }
  for (let sy = 0; sy < box.h; sy++) {
    for (let sx = 0; sx < box.w; sx++) {
      const s = ((box.y0 + sy) * sprite.width + box.x0 + sx) * 4;
      if (sprite.data[s + 3] === 0) continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const d = ((top + sy * scale + dy) * size + left + sx * scale + dx) * 4;
          out[d] = sprite.data[s];
          out[d + 1] = sprite.data[s + 1];
          out[d + 2] = sprite.data[s + 2];
          out[d + 3] = 255;
        }
      }
    }
  }
  return encodePng(size, size, out);
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const outDir = resolve(root, 'public');
  mkdirSync(outDir, { recursive: true });
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { composeBlueberry } = await server.ssrLoadModule('/src/sprites/blueberry/index.ts');
    const { composeFruit } = await server.ssrLoadModule('/src/sprites/fruit/index.ts');
    const { toRgba } = await server.ssrLoadModule('/src/sprites/compose.ts');
    const blueberry = toRgba(composeBlueberry({ pose: 'sit' }));
    const fruit = toRgba(composeFruit('blueberry'));

    // `fill` is the share of the icon the sprite may use. The maskable icon keeps the art inside
    // the central safe zone that platforms may crop to.
    const files = [
      ['apple-touch-icon.png', 180, blueberry, 0.72],
      ['icon-192.png', 192, blueberry, 0.72],
      ['icon-512.png', 512, blueberry, 0.72],
      ['icon-maskable-512.png', 512, blueberry, 0.54],
      ['favicon.png', 32, fruit, 0.8],
    ];
    for (const [name, size, sprite, fill] of files) {
      writeFileSync(resolve(outDir, name), renderIcon(size, sprite, fill));
      console.log(`public/${name} (${size}x${size})`);
    }
  } finally {
    await server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
