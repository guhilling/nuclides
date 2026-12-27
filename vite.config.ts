import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** What CloudFront sends with every page, so that the browser tests fail on a page it would break. */
function headers(): Record<string, string> {
  const code = readFileSync('deployment/aws-tofu/site/functions/viewer-response.js', 'utf8');
  return new Function(`${code}; return HEADERS;`)() as Record<string, string>;
}

export default defineConfig({
  // The data is most of it, and every visitor needs it.
  build: { chunkSizeWarningLimit: 900 },
  preview: { headers: headers() },
  test: { include: ['src/**/*.test.ts', 'tools/**/*.test.ts'] },
});
