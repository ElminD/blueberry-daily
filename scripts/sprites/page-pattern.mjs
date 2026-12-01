// Writes the page background tile, src/sprites/fruit/page-pattern.svg, from the fruit grids.
//
//   node scripts/sprites/page-pattern.mjs
//
// Run it after changing the fruit or the pattern layout in src/sprites/fruit/pattern.ts;
// a test fails while the file is out of date. Like the contact sheet, it loads the
// TypeScript source through Vite's SSR module loader.

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'src/sprites/fruit/page-pattern.svg');
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { buildPagePattern } = await server.ssrLoadModule('/src/sprites/fruit/pattern.ts');
  const svg = buildPagePattern();
  writeFileSync(out, `${svg}\n`);
  console.log(`Wrote ${out} (${svg.length} bytes)`);
} finally {
  await server.close();
}
