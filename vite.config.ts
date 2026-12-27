import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The data is most of it, and every visitor needs it.
  build: { chunkSizeWarningLimit: 700 },
  test: { include: ['src/**/*.test.ts', 'tools/**/*.test.ts'] },
});
