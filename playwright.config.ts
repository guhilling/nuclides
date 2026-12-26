import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // The Chrome that is there anyway, here and on GitHub's runners.
  use: { channel: 'chrome', baseURL: 'http://localhost:4179', locale: 'de-DE', viewport: { width: 1280, height: 800 } },
  webServer: { command: 'npx vite preview --port 4179 --strictPort', url: 'http://localhost:4179', reuseExistingServer: false },
  forbidOnly: Boolean(process.env.CI),
});
