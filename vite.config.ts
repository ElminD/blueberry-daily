import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { buildPrecacheList, hashText, renderWorker } from './src/pwa/precache';

/** Every file under a folder, as paths relative to it. */
function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full, base) : [relative(base, full)];
  });
}

/**
 * Writes dist/sw.js after the build: the worker template with the precache list (every built
 * file) and a cache version that changes whenever any built file's content changes.
 */
function serviceWorkerPlugin() {
  let outDir = 'dist';
  let base = '/';
  return {
    name: 'blueberry-service-worker',
    apply: 'build' as const,
    configResolved(config: { build: { outDir: string }; root: string; base: string }) {
      outDir = resolve(config.root, config.build.outDir);
      base = config.base;
    },
    closeBundle() {
      const files = listFiles(outDir).map((file) => file.replace(/\\/g, '/'));
      const urls = buildPrecacheList(files, base);
      const digest = createHash('sha256');
      for (const file of [...files].sort()) {
        if (file === 'sw.js') continue;
        digest.update(file).update(readFileSync(join(outDir, file)));
      }
      const version = hashText(digest.digest('hex'));
      const template = readFileSync(resolve(__dirname, 'src/pwa/service-worker.js'), 'utf8');
      writeFileSync(join(outDir, 'sw.js'), renderWorker(template, urls, version));
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the app from /blueberry-daily/; everywhere else it sits at the root.
  base: process.env.BASE_PATH ?? '/',
  // `npm run dev:server` runs the account API next to the dev server. Without it the app plays on without accounts.
  server: { proxy: { '/api': 'http://localhost:8787' } },
  // vitest 2 bundles vite 5 types while the app uses vite 6, so the plugin type needs a cast.
  plugins: [react() as never, serviceWorkerPlugin() as never],
  test: {
    environment: 'jsdom',
    // Local agent worktrees and the old throwaway code live inside the repo folder.
    exclude: ['**/node_modules/**', '**/dist/**', '.claude/**', 'old/**'],
  },
});
