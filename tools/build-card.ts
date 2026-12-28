/**
 * Writes public/card.jpg, the picture that LinkedIn, Facebook and messengers show beside a link to the site.
 * Run `npm run build`, then `npm run card`, and look at the result.
 */
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4180 } });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto('http://localhost:4180/?view=space&scheme=dark&lang=de&intro=false&legend=false#U-238');
// Only the map, with the name of the site over its empty corner.
await page.addStyleTag({
  content: `
    #top, #details, #strip, .foot, .zoom, .legend, .peek { display: none !important; }
    main { display: block !important; }
    .map { height: 630px !important; }
    .shown { position: absolute; left: 56px; top: 44px; color: #fff; font: 700 76px/1.05 'Source Sans 3 Variable'; }
    .shown small { display: block; margin-top: 14px; font: 500 34px/1.3 'Source Sans 3 Variable'; }
    .address { position: absolute; right: 48px; bottom: 34px; color: #fff; font: 600 32px 'Source Sans 3 Variable'; }`,
});
await page.evaluate(() => {
  const add = (name: string, ...parts: (string | Node)[]) => {
    const box = document.createElement('div');
    box.className = name;
    box.append(...parts);
    document.querySelector('#map')!.append(box);
  };
  const small = document.createElement('small');
  small.textContent = 'Chart of nuclides';
  add('shown', 'Nuklidkarte', small);
  add('address', 'nuclides.hilling.it');
});
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1200);
await page.screenshot({ path: fileURLToPath(new URL('../public/card.jpg', import.meta.url)), type: 'jpeg', quality: 86 });
await browser.close();
await server.close();
