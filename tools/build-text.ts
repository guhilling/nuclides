/**
 * Writes dist/txt/ after the build: the chart as text files for the terminal (src/text/files.ts). `txt/sum` changes
 * with any of them, so that a deployment uploads the thousands of files only when there is something new.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

// The modules read data the way Vite does, so Vite loads them.
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { textFiles } = (await vite.ssrLoadModule('/src/text/files.ts')) as typeof import('../src/text/files.ts');
const files = textFiles();
await vite.close();
const folder = new URL('../dist/txt/', import.meta.url);
mkdirSync(folder, { recursive: true });
const sum = createHash('sha256');
for (const [name, text] of files) {
  writeFileSync(new URL(name, folder), text);
  sum.update(`${name}\n${text}`);
}
writeFileSync(new URL('sum', folder), `${sum.digest('hex')}\n`);
console.log(`dist/txt: ${files.size} files`);
