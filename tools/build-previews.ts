/**
 * Writes src/data/previews.json and src/previews/ from Wikipedia and Wikimedia Commons (doc/data.md).
 * Run it with `npm run previews` after changing an event's article or data/previews.json, and look at the result:
 * both change every day.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ARTICLES, type Article, type Picture, type Previews } from '../src/content/previews.ts';
import { authorOf, doubtOf, isUsable, plain, shorten } from './previews.ts';

/** Width and height at most; there is a second file of twice the size for screens of high resolution. */
const SIZE = 330;
const LANGS = ['de', 'en'] as const;
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
/** What people chose: another Commons file than the article's first picture, what it shows, its author where
 * Commons is unclear, why it is free in Germany where Commons only says so of another country, and the German article
 * where Wikipedia links none (`null`: none that fits). */
const choices = JSON.parse(read('data/previews.json')) as Record<string, { file?: string; de?: string; en?: string; author?: string; rights?: string; german?: string | null }>;

/** Answers are kept, so that a second run asks only for what is new; delete the folder for everything afresh. */
const CACHE = new URL('../node_modules/.cache/previews/', import.meta.url);
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function get(url: string): Promise<Buffer> {
  const kept = new URL(createHash('sha256').update(url).digest('hex'), CACHE);
  if (existsSync(kept)) return readFileSync(kept);
  for (let attempt = 1; ; attempt++) {
    // Wikimedia asks for few requests, one after the other.
    await wait(1000);
    const response = await fetch(url, { headers: { 'user-agent': 'static-site-build/1.0' } });
    if (response.ok) {
      const bytes = Buffer.from(await response.arrayBuffer());
      writeFileSync(kept, bytes);
      return bytes;
    }
    if (attempt === 8 || (response.status !== 429 && response.status < 500)) throw new Error(`${response.status} for ${url}`);
    await wait(Math.max(Number(response.headers.get('retry-after')) || 0, attempt * 10) * 1000);
  }
}

const json = async (url: string) => JSON.parse((await get(url)).toString()) as any;

/** The pages by the titles asked for, whatever they were redirected to; 20 at a time, as many as get a text. */
async function query(host: string, titles: string[], parameters: Record<string, string>): Promise<Map<string, any>> {
  const found = new Map<string, any>();
  for (let i = 0; i < titles.length; i += 20) {
    const asked = titles.slice(i, i + 20);
    const search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', ...parameters, titles: asked.join('|') });
    const answer = await json(`https://${host}/w/api.php?${search}`);
    if (answer.continue) throw new Error(`${host} gives only a part: ${JSON.stringify(answer.continue)}`);
    for (const title of asked) {
      let name = title;
      for (const { from, to } of [...(answer.query.normalized ?? []), ...(answer.query.redirects ?? [])]) if (from === name) name = to;
      found.set(title, answer.query.pages.find((page: any) => page.title === name));
    }
  }
  return found;
}

function textOf(lang: (typeof LANGS)[number], page: any): Article {
  if (!page?.extract) throw new Error(`${lang}: no text for ${page?.title}`);
  return { title: page.title, text: shorten(page.extract, lang), url: page.canonicalurl };
}

async function pictureOf(file: string, page: any, name: string): Promise<Picture | null> {
  const info = page?.imageinfo?.[0];
  if (!info) return null;
  const meta = (key: string) => plain(info.extmetadata[key]?.value ?? '');
  const licence = meta('LicenseShortName');
  if (!isUsable(licence)) {
    console.log(`  ${file}: licence "${licence}" is not usable`);
    return null;
  }
  const doubt = doubtOf(meta('Categories'));
  if (doubt && !choices[name]?.rights) {
    console.log(`  ${file}: "${doubt}" may not hold in Germany`);
    return null;
  }
  const bytes = await get(info.thumburl);
  const slug = name.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  const save = (size: number, suffix: string) =>
    sharp(bytes).flatten({ background: '#fff' }).resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(fileURLToPath(new URL(`../src/previews/${slug}${suffix}.jpg`, import.meta.url)));
  const { author, de, en } = choices[name] ?? {};
  const { width, height } = await save(SIZE, '');
  await save(2 * SIZE, '@2x');
  return {
    file: slug,
    width,
    height,
    shows: de && en ? { de, en } : null,
    author: author ?? (authorOf(meta('Attribution'), meta('Artist')) || (/^(https?:|own work$)/i.test(meta('Credit')) ? '' : meta('Credit'))),
    licence,
    licenceUrl: meta('LicenseUrl').replace(/^http:/, 'https:'),
    source: info.descriptionurl,
  };
}

const elements = read('src/content/elements.psv').trim().split('\n').slice(1).map((line) => line.split('|')[2]!);
const events = JSON.parse(read('src/content/events.json')) as { article: string }[];
const names = [...new Set(['Neutron', ...elements.map((name) => ARTICLES[name] ?? name), ...events.map(({ article }) => article)])];

rmSync(new URL('../src/previews', import.meta.url), { recursive: true, force: true });
mkdirSync(new URL('../src/previews', import.meta.url), { recursive: true });
mkdirSync(CACHE, { recursive: true });

const ARTICLE = { piprop: 'name', pilicense: 'free', pilimit: '50', exintro: '1', explaintext: '1', exlimit: '20', inprop: 'url' };
const english = await query('en.wikipedia.org', names, { prop: 'langlinks|pageimages|extracts|info', lllang: 'de', lllimit: '500', ...ARTICLE });
const germanOf = (name: string): string | undefined =>
  choices[name]?.german === null ? undefined : (choices[name]?.german ?? english.get(name).langlinks?.[0]?.title.split('#')[0]);
const german = await query('de.wikipedia.org', names.map(germanOf).filter((title) => title !== undefined), { prop: 'pageimages|extracts|info', ...ARTICLE });
const filesOf = (name: string): string[] =>
  (choices[name]?.file ? [choices[name].file] : [english.get(name).pageimage, german.get(germanOf(name) ?? '')?.pageimage])
    .filter((file) => typeof file === 'string')
    .map((file) => file.replaceAll('_', ' '));
const files = [...new Set(names.flatMap(filesOf))].map((file) => `File:${file}`);
const pictures = await query('commons.wikimedia.org', files, { prop: 'imageinfo', iiprop: 'extmetadata|url', iiurlwidth: '960' });

const previews: Previews = {};
for (const name of names) {
  if (english.get(name).missing) throw new Error(`No article: ${name}`);
  const other = germanOf(name);
  let picture: Picture | null = null;
  for (const file of filesOf(name)) picture ??= await pictureOf(file, pictures.get(`File:${file}`), name);
  previews[name] = { de: other ? textOf('de', german.get(other)) : null, en: textOf('en', english.get(name)), picture };
  console.log(`${name}: ${other ?? 'NO GERMAN'}, ${picture ? `${picture.file} (${picture.licence}; ${picture.author})` : 'NO PICTURE'}`);
}
writeFileSync(new URL('../src/data/previews.json', import.meta.url), `${JSON.stringify(previews, null, 1)}\n`);
