// Writes a PNG contact sheet of every Blueberry Sprite variation at 6x scale, each labeled.
//
//   npm run sprites:sheet -- path/to/sheet.png [scale]
//
// The sprite source is TypeScript, so this loads it through Vite's SSR module loader
// (Vite is already a dev dependency). The PNG is encoded with node:zlib only.

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';

// An optional second argument changes the scale, for close-ups while drawing.
const SCALE = Number(process.argv[3] ?? 6);
const COLUMNS = 5;
const PAD = 12;
const FONT_SCALE = 2;
const LABEL_HEIGHT = 5 * FONT_SCALE + 8;
const SHEET_BG = [0x1f, 0x13, 0x38];
const CELL_BG = [0x2b, 0x1b, 0x4d]; // the app background
const LABEL_FG = [0xf1, 0xeb, 0xff];

// 3x5 pixel font: each glyph is 5 rows of 3 bits.
const FONT = {
  A: ['111', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['111', '100', '100', '100', '111'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['111', '100', '101', '101', '111'], H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '111'],
  K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'],
  O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'],
  Q: ['111', '101', '101', '111', '001'], R: ['110', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
  '-': ['000', '000', '111', '000', '000'], '+': ['000', '010', '111', '010', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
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

function labelFor({ pose, reaction, outfit }) {
  return [pose, reaction, outfit].filter(Boolean).join(' ').toUpperCase();
}

async function main() {
  const out = process.argv[2];
  if (!out) {
    console.error('Usage: node scripts/sprites/contact-sheet.mjs <output.png>');
    process.exit(1);
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const sprites = await server.ssrLoadModule('/src/sprites/blueberry/index.ts');
    const { toRgba } = await server.ssrLoadModule('/src/sprites/compose.ts');
    const variations = sprites.allVariations();

    const size = sprites.SPRITE_SIZE * SCALE;
    const cellW = size + PAD * 2;
    const cellH = size + PAD * 2 + LABEL_HEIGHT;
    const rows = Math.ceil(variations.length / COLUMNS);
    const width = cellW * COLUMNS + PAD;
    const height = cellH * rows + PAD;
    const img = Buffer.alloc(width * height * 4);

    const fill = (x0, y0, w, h, [r, g, b]) => {
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          const i = (y * width + x) * 4;
          img[i] = r;
          img[i + 1] = g;
          img[i + 2] = b;
          img[i + 3] = 255;
        }
      }
    };
    const text = (x0, y0, str, color) => {
      let x = x0;
      for (const ch of str) {
        const glyph = FONT[ch] ?? FONT[' '];
        glyph.forEach((row, gy) => {
          for (let gx = 0; gx < 3; gx++) {
            if (row[gx] === '1') fill(x + gx * FONT_SCALE, y0 + gy * FONT_SCALE, FONT_SCALE, FONT_SCALE, color);
          }
        });
        x += 4 * FONT_SCALE;
      }
    };

    fill(0, 0, width, height, SHEET_BG);
    variations.forEach((variation, index) => {
      const cx = PAD + (index % COLUMNS) * cellW;
      const cy = PAD + Math.floor(index / COLUMNS) * cellH;
      fill(cx, cy, cellW - PAD, cellH - PAD, CELL_BG);
      const { data, width: sw, height: sh } = toRgba(sprites.composeBlueberry(variation));
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          if (data[i + 3] === 0) continue;
          fill(cx + PAD / 2 + x * SCALE, cy + PAD / 2 + y * SCALE, SCALE, SCALE, [data[i], data[i + 1], data[i + 2]]);
        }
      }
      text(cx + PAD / 2, cy + PAD / 2 + size + 6, labelFor(variation), LABEL_FG);
    });

    writeFileSync(out, encodePng(width, height, img));
    console.log(`Wrote ${variations.length} sprites to ${out} (${width}x${height})`);
  } finally {
    await server.close();
  }
}

await main();
