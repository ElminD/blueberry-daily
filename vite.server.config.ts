import { defineConfig } from 'vite';

// Bundles server/index.ts into dist-server/index.js. It shares code with the app (scoring, the
// progress checks), which is why it goes through a build. Packages stay in node_modules.
export default defineConfig({
  publicDir: false,
  build: { ssr: 'server/index.ts', outDir: 'dist-server', target: 'node22', emptyOutDir: true },
});
