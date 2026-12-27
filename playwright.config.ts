import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // The Chrome that is there anyway, here and on GitHub's runners.
  use: { channel: 'chrome', baseURL: 'http://localhost:4179', locale: 'de-DE', viewport: { width: 1280, height: 800 } },
  // A preview that is open for a look does not stand in the way.
  webServer: { command: 'npx vite preview --port 4179 --strictPort --bypass-lock', url: 'http://localhost:4179', reuseExistingServer: false },
  forbidOnly: Boolean(process.env.CI),
});
