/**
 * Writes src/data/ascii.json: the pictures of the elements in characters, for the nerd mode's ASCII and the text files.
 * Run it with `npm run ascii` after `npm run previews`, and look at the result.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ARTICLES, type Previews } from '../src/content/previews.ts';

/** At most, in characters; one is about twice as high as wide. */
const [WIDTH, HEIGHT] = [60, 30];
/** From nothing to as much as a character can cover. */
const RAMP = ' .:-=+*#%@';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const previews = JSON.parse(read('src/data/previews.json')) as Previews;
const elements = read('src/content/elements.psv').trim().split('\n').slice(1).map((line) => line.split('|')[2]!);

const art: Record<string, string[]> = {};
for (const name of ['Neutron', ...elements]) {
  const picture = previews[ARTICLES[name] ?? name]?.picture;
  if (!picture || art[picture.file]) continue;
  const scale = Math.min(WIDTH / picture.width, (HEIGHT * 2) / picture.height);
  const [width, height] = [Math.round(picture.width * scale), Math.round((picture.height * scale) / 2)];
  const { data } = await sharp(fileURLToPath(new URL(`../src/previews/${picture.file}@2x.jpg`, import.meta.url)))
    .greyscale().resize(width, height, { fit: 'fill' }).normalise({ lower: 2, upper: 98 }).sharpen().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => data[y * width + x]! / 255;
  const edge = [...Array.from({ length: width }, (_, x) => [at(x, 0), at(x, height - 1)]), ...Array.from({ length: height }, (_, y) => [at(0, y), at(width - 1, y)])].flat();
  // Characters are bright on black here. A white background would be the brightest of all, so it is turned into nothing.
  const isTurned = edge.reduce((sum, x) => sum + x, 0) / edge.length > 0.6;
  art[picture.file] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => RAMP[Math.min(RAMP.length - 1, Math.floor((isTurned ? 1 - at(x, y) : at(x, y)) * RAMP.length))]).join('').trimEnd());
}
writeFileSync(new URL('../src/data/ascii.json', import.meta.url), `${JSON.stringify(art, null, 1)}\n`);
console.log(`${Object.keys(art).length} pictures`);
