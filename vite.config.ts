import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/** What CloudFront sends with every page, except what needs HTTPS, so that the browser tests fail on a page it would break. */
function headers(): Record<string, string> {
  const code = readFileSync('deployment/aws-tofu/site/functions/viewer-response.js', 'utf8');
  const all = new Function(`${code}; return HEADERS;`)() as Record<string, string>;
  // The preview has no HTTPS. Safari would ask for scripts and styles by HTTPS even on localhost, and show a blank page.
  delete all['strict-transport-security'];
  all['content-security-policy'] = all['content-security-policy']!.replace('; upgrade-insecure-requests', '');
  return all;
}

export default defineConfig({
  // The data is most of it, and every visitor needs it.
  build: { chunkSizeWarningLimit: 900, rollupOptions: { input: ['index.html', 'datenschutz.html', 'impressum.html'] } },
  preview: { headers: headers() },
  test: { include: ['src/**/*.test.ts', 'tools/**/*.test.ts'] },
});
