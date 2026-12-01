import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // vitest 2 bundles vite 5 types while the app uses vite 6, so the plugin type needs a cast.
  plugins: [react() as never],
  test: {
    environment: 'jsdom',
    // Local agent worktrees and the old throwaway code live inside the repo folder.
    exclude: ['**/node_modules/**', '**/dist/**', '.claude/**', 'old/**'],
  },
});
