import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.locator('#details h2');
const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

/** How many different colours a part of the canvas has: a blank one has one. */
const coloursOf = (page: Page, canvas: string) =>
  page.locator(canvas).evaluate((element: HTMLCanvasElement) => {
    const { data } = element.getContext('2d')!.getImageData(0, 0, element.width, element.height);
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 404) seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    return seen.size;
  });

const pick = async (page: Page, id: string, value: string) => {
  await page.click(id);
  await page.click(`.picker:has(${id}) [data-value="${value}"]`);
};

test('finds a nuclide, and its address leads back to it', async ({ page }) => {
  await page.goto('/?intro=false');
  await page.fill('#search', 'Blei-214');
  await page.press('#search', 'Enter');
  await expect(heading(page)).toHaveText('214Pb');
  await expect(page).toHaveURL(/#Pb-214$/);
  await page.reload();
  await expect(heading(page)).toHaveText('214Pb');
  await expect(page).toHaveTitle(/Pb-214/);
  await page.fill('#search', 'Quatsch');
  await page.press('#search', 'Enter');
  await expect(heading(page)).toHaveText('214Pb');
});

test('follows links, back and forth', async ({ page }) => {
  await page.goto('/#U-238');
  await page.locator('#details a', { hasText: 'Th-234' }).click();
  await expect(heading(page)).toHaveText('234Th');
  await page.goBack();
  await expect(heading(page)).toHaveText('238U');
  await page.fill('#search', 'C-14');
  await page.press('#search', 'Enter');
  await page.goBack();
  await expect(heading(page)).toHaveText('238U');
  await page.locator('#strip a[data-id="Rn-222"]').click();
  await expect(heading(page)).toHaveText('222Rn');
});

for (const view of ['flat', 'space', 'table']) {
  test(`shows, hovers, zooms and plays: ${view}`, async ({ page }) => {
    await page.goto(`/?view=${view}#Ra-226`);
    await expect.poll(() => coloursOf(page, '#base')).toBeGreaterThan(5);
    const box = (await page.locator('#over').boundingBox())!;
    // Somewhere on the way across the middle there is another nuclide.
    let found = '';
    for (let x = 0.4; x < 0.8 && (!found || found === '226Ra'); x += 0.03) {
      await page.mouse.move(box.x + box.width * x, box.y + box.height * 0.5);
      // Only a rest counts.
      await expect(heading(page)).toHaveText('226Ra');
      await page.waitForTimeout(1100);
      found = (await heading(page).textContent())!;
    }
    expect(found).not.toBe('226Ra');
    await page.mouse.move(5, 5);
    await expect(heading(page)).toHaveText('226Ra');
    await page.locator('#zoom button').first().click();
    await page.click('#play');
    await expect(page.locator('#now')).toContainText('Ra-226');
    await page.click('#play');
    await page.keyboard.press('ArrowRight');
    // A new size draws the chain anew, and must not lose where the decay is.
    await page.setViewportSize({ width: 1100, height: 700 });
    await expect(page.locator('#now')).toContainText('Rn-222');
    await expect(page.locator('#strip a.here')).toHaveAttribute('data-id', 'Rn-222');
    await expect(page.locator('#now')).toContainText('Heliumkern');
    await page.focus('#over');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#now')).toContainText('Ra-226');
    await page.keyboard.press('Escape');
    await expect(page.locator('#now')).toBeEmpty();
  });
}

test('works by keyboard', async ({ page }) => {
  await page.goto('/?view=flat#C-14');
  await page.focus('#over');
  await page.keyboard.press('ArrowLeft');
  await expect(heading(page)).toHaveText('13C');
  await page.keyboard.press('ArrowUp');
  await expect(heading(page)).toHaveText('14N');
  await expect(page.locator('#strip h2')).toHaveText('Zerfälle, die zu N-14 führen');
});

test('plays a swarm of 100 atoms to the end', async ({ page }) => {
  await page.goto('/?playback=swarm&pace=2#Tl-208');
  await page.click('#play');
  await expect(page.locator('#now')).toHaveText('Alle Atome sind am Ziel', { timeout: 15_000 });
});

test('tells the history: stops at an element, goes on by a click, and can do without', async ({ page }) => {
  await page.goto('/?intro=false');
  const at = (year: number) =>
    page.locator('#timeline input').evaluate((input: HTMLInputElement, value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input'));
    }, year);
  await at(1885);
  await expect(page.locator('#timeline b')).toHaveText('1885');
  await page.locator('#timeline').getByRole('button', { name: 'Entdeckungsgeschichte abspielen' }).click();
  await expect(page.locator('.card.element h2')).toContainText('Fluor');
  await expect(page.locator('.card.element')).toContainText('Henri Moissan');
  await page.locator('.card.element').getByRole('button', { name: 'Weiter' }).click();
  await expect(page.locator('.card.element h2')).toContainText('Germanium');
  await page.locator('.card.element').getByRole('button', { name: 'Nicht mehr anhalten' }).click();
  await expect(page.locator('.card.element')).toHaveCount(0);
  await expect(page.locator('#timeline b')).toHaveText('1896', { timeout: 10_000 });
  await expect(page.locator('.card')).toContainText('Radioaktivität');
  await expect(page.locator('.card.element')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#timeline b')).toHaveText('2020');
});

test('has the same colours in both modes, whatever was chosen before', async ({ page }) => {
  await page.goto('/impressum.html');
  await page.evaluate(() =>
    localStorage.setItem('nuclides', JSON.stringify({ colour: 'binding', tiles: 'contrast', cards: 'grey', divided: false, primordial: false, line: 'mode', stage: false, basin: true, intro: false, scheme: 'light' })),
  );
  const drawn = () => page.locator('#base').evaluate((canvas: HTMLCanvasElement) => [...canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data]);
  for (const view of ['table', 'flat', 'space']) {
    const pictures: number[][] = [];
    for (const path of ['/', '/nerd']) {
      await page.goto(`${path}?view=${view}&intro=false&lang=de#H-1`);
      await expect(page.locator('#nerd')).toHaveAttribute('aria-pressed', String(path === '/nerd'));
      await page.waitForTimeout(400);
      pictures.push(await drawn());
    }
    const [normal, nerd] = pictures as [number[], number[]];
    expect(nerd.length, view).toBe(normal.length);
    // Soft edges differ a little even between two visits in the same mode, now and then in some dozen of the millions of
    // values; a single tile of another colour has more than that.
    expect(normal.filter((value, i) => Math.abs(value - nerd[i]!) > 2).length, view).toBeLessThan(100);
  }
});

test('closes the cards of the timeline without a keyboard, and leads back to today', async ({ page }) => {
  await page.goto('/?intro=false&lang=de');
  const bar = page.locator('#timeline');
  const year = bar.locator('b');
  const today = bar.getByRole('button', { name: 'Heute' });
  const cards = page.locator('#cards .card');
  const cross = (card: ReturnType<Page['locator']>) => card.getByRole('button', { name: 'Schließen' });
  const pauseAtHydrogen = async () => {
    await bar.locator('input').fill('1765');
    await bar.getByRole('button', { name: 'Entdeckungsgeschichte abspielen' }).click();
    await expect(page.locator('.card.element h2')).toContainText('Wasserstoff');
    await bar.getByRole('button', { name: 'Entdeckungsgeschichte anhalten' }).click();
    await expect(cards).toHaveCount(2);
  };
  await expect(today).toBeHidden();
  // Each by its own cross; pressing the text does nothing.
  await pauseAtHydrogen();
  await page.locator('.card.element h2').click();
  await expect(cards).toHaveCount(2);
  await cross(page.locator('.card.element')).click();
  await expect(cards).toHaveCount(1);
  await cross(cards).click();
  await expect(cards).toHaveCount(0);
  await expect(year).toHaveText('1766');
  // All by a press on the map, which chooses nothing yet.
  await pauseAtHydrogen();
  const chosen = await heading(page).getAttribute('aria-label');
  const map = (await page.locator('#over').boundingBox())!;
  await page.mouse.click(map.x + map.width * 0.8, map.y + map.height * 0.5);
  await expect(cards).toHaveCount(0);
  await expect(year).toHaveText('1766');
  await expect(heading(page)).toHaveAttribute('aria-label', chosen!);
  await today.click();
  await expect(year).toHaveText('2020');
  await expect(today).toBeHidden();
  // While the years pass, the cross goes on.
  await bar.locator('input').fill('1765');
  await bar.getByRole('button', { name: 'Entdeckungsgeschichte abspielen' }).click();
  await cross(page.locator('.card.element')).click();
  await expect(year).not.toHaveText('1766');
  await expect(bar.getByRole('button', { name: 'Entdeckungsgeschichte anhalten' })).toBeVisible();
});

test('previews Wikipedia with picture, author and licence, and asks nobody else for it', async ({ page }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => !/^(http:\/\/localhost|data:)/.test(request.url()) && elsewhere.push(request.url()));
  await page.goto('/#He-4');
  const preview = page.locator('#details .preview');
  await preview.scrollIntoViewIfNeeded();
  await expect.poll(() => preview.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(100);
  await expect(preview).toContainText('Wikipedia: Helium');
  await expect(preview.locator('figcaption')).toContainText('CC BY-SA');
  await expect(preview.locator('figcaption')).toContainText('verkleinert');
  await expect(preview.getByRole('link', { name: 'AutorInnen' })).toHaveAttribute('href', 'https://de.wikipedia.org/wiki/Helium?action=history');
  // Under the pointer it moves to the map, without the caption but with the author.
  await expect(preview).toContainText('leuchtet in einer Gasentladungsröhre');
  const box = (await page.locator('#over').boundingBox())!;
  const glance = page.locator('#glance');
  for (let x = 0.4; x < 0.7 && !(await glance.isVisible()); x += 0.03) {
    await page.mouse.move(box.x + box.width * x, box.y + box.height * 0.5);
    await page.waitForTimeout(1100);
  }
  await expect(glance).toContainText('Wikipedia: ');
  await expect(glance.locator('figcaption')).toContainText('Bild: ');
  await expect(glance.locator('figcaption span')).toHaveCount(0);
  await expect(preview).toHaveCount(0);
  await page.mouse.move(5, 5);
  // It stays a moment, and the panel is without one until the next choice.
  await expect(glance).toBeVisible();
  await expect(glance).toBeHidden();
  await expect(preview).toHaveCount(0);
  await page.fill('#search', 'He-4');
  await page.press('#search', 'Enter');
  await expect(preview).toContainText('Wikipedia: Helium');
  await page.locator('#timeline input').evaluate((input: HTMLInputElement) => {
    input.value = '1942';
    input.dispatchEvent(new Event('input'));
  });
  await expect(page.locator('.card img')).toBeVisible();
  await expect(page.locator('.card a', { hasText: /^Wikipedia$/ })).toHaveCount(1);
  // Whoever reads stops the years.
  await page.click('#timeline button');
  await page.locator('.card summary').first().click();
  const year = await page.locator('#timeline b').textContent();
  await page.waitForTimeout(3000);
  await expect(page.locator('#timeline b')).toHaveText(year!);
  await page.goto('/?previews=false#He-4');
  await expect(page.locator('.preview')).toHaveCount(0);
  expect(elsewhere).toEqual([]);
});

test('opens dark, with the periodic table and one of the long decay series', async ({ page }) => {
  await page.goto('/?pace=2');
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
  await expect(page.locator('#top [data-value="table"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(heading(page)).toHaveText(/^(238U|235U|232Th|237Np)$/);
  await expect(page.locator('#now')).toBeVisible();
  // A reload is a new visit, a link is not.
  await page.reload();
  await expect(page.locator('#now')).toBeVisible();
  // At its end the map is free again.
  await expect(page.locator('#now')).toBeEmpty({ timeout: 25_000 });
  await page.goto('/#Rn-222');
  await expect(heading(page)).toHaveText('222Rn');
  await expect(page.locator('#now')).toBeEmpty();
});

test('opens quietly for those who prefer less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(heading(page)).toHaveText('238U');
  await expect(page.locator('#now')).toBeEmpty();
});

test('shows the neutron in the periodic table only while it is chosen', async ({ page }) => {
  await page.goto('/#H-1');
  const picture = () => page.locator('#base').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.waitForTimeout(300);
  const without = await picture();
  await page.fill('#search', 'n-1');
  await page.press('#search', 'Enter');
  await expect.poll(picture).not.toBe(without);
  await page.fill('#search', 'H-1');
  await page.press('#search', 'Enter');
  await expect.poll(picture).toBe(without);
});

test('every setting can be changed, is kept unless it changes colours, and can be reset', async ({ page }) => {
  await page.goto('/nerd?intro=false');
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  const labels = await page.locator('#panel :is(input, select)').evaluateAll((all) => all.map((box) => box.closest('label')!.textContent!));
  const colours = ['Kachelfarben', 'Kacheln nach', 'Uralte', 'Elemente im Periodensystem', 'Farbe der Linien', 'Alles hervorheben, was zum gewählten Nuklid führt', '3D immer auf dunkler Bühne'];
  const isColour = labels.map((label) => colours.some((start) => label.startsWith(start)));
  expect(isColour.filter(Boolean)).toHaveLength(colours.length);
  for (const box of await page.locator('#panel input').all()) await box.click();
  for (const box of await page.locator('#panel select').all()) await box.selectOption({ index: 1 });
  const read = () => page.locator('#panel :is(input, select)').evaluateAll((all) => all.map((box) => (box instanceof HTMLInputElement ? box.checked : (box as HTMLSelectElement).value)));
  const changed = await read();
  await page.reload();
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  const kept = await read();
  kept.forEach((value, i) => expect(value === changed[i], labels[i]).toBe(!isColour[i]));
  await page.getByRole('button', { name: 'Alles zurücksetzen' }).click();
  expect(await read()).not.toEqual(changed);
});

test('runs under the headers of the published site', async ({ page }) => {
  const response = await page.goto('/?intro=false');
  expect(response!.headers()['content-security-policy']).toContain("default-src 'self'");
  // Safari would then find neither scripts nor styles on localhost.
  expect(response!.headers()['content-security-policy']).not.toContain('upgrade-insecure-requests');
  await expect(heading(page)).toHaveText('238U');
  expect(await page.evaluate(async () => [...(await document.fonts.ready)].filter(({ status }) => status === 'loaded').length)).toBeGreaterThan(0);
});

test('survives damaged links', async ({ page }) => {
  await page.goto('/?constructor=1&intro=false#U-238%');
  await expect(heading(page)).toHaveText('238U');
});

test('keeps focus, filters and the browser’s own keys', async ({ page }) => {
  await page.goto('/nerd?view=flat&predicted=false#U-238');
  const alpha = page.getByRole('button', { name: 'Alpha' });
  await alpha.focus();
  await page.keyboard.press('Enter');
  await expect(alpha).toBeFocused();
  await expect(alpha).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#colour').focus();
  await pick(page, '#colour', 'life');
  await expect(page.locator('#colour')).toBeFocused();
  await page.locator('#over').focus();
  await page.keyboard.press('Alt+ArrowUp');
  await expect(heading(page)).toHaveText('238U');
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('#details')).not.toContainText('noch nie');
});

test('a choice wins over the address after a reload', async ({ page }) => {
  await page.goto('/?view=table&lang=en');
  await page.getByRole('button', { name: 'Deutsch' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Touren' })).toBeVisible();
  await expect(page.locator('#top [data-value="table"]')).toHaveAttribute('aria-pressed', 'true');
});

/** Every press on *Next* adds a thought; this goes on to the stop with this number. */
const goToStop = async (page: Page, stop: number) => {
  const card = page.locator('.card.tour');
  for (let i = 0; i < 12 && !new RegExp(`(Station ${stop} von|Stop ${stop} of)`).test((await card.textContent())!); i++) await card.locator('.main').click();
  await expect(card).toContainText(new RegExp(`(Station ${stop} von|Stop ${stop} of)`));
};

test('begins the first visit with the introduction, and only that one', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.card.tour');
  await expect(card).toContainText('wozu zwei Karten?');
  // Search engines see a first visit, too.
  await expect(page).toHaveTitle(/^Nuklidkarte/);
  // Nothing was chosen yet, so a reload is still the first visit.
  await page.reload();
  await expect(card).toContainText('Station 1 von');
  await goToStop(page, 3);
  await expect(page.locator('#top [data-value="flat"]')).toHaveAttribute('aria-pressed', 'true');
  await card.getByRole('button', { name: 'Tour beenden' }).click();
  await page.goto('/');
  await expect(page.locator('#now')).not.toBeEmpty();
  await expect(card).toHaveCount(0);
});

test('adds one thought at a time to a stop, highlights what it is about, and takes it back', async ({ page }) => {
  await page.goto('/?intro=false');
  await page.getByRole('button', { name: 'Touren' }).click();
  await page.locator('.tours button', { hasText: 'Was das Periodensystem verrät' }).click();
  const card = page.locator('.card.tour');
  await goToStop(page, 2);
  const picture = () => page.locator('#over').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await expect(card.locator('.thoughts p')).toHaveCount(1);
  await page.waitForTimeout(900);
  const sodium = await picture();
  await card.getByRole('button', { name: 'Weiter' }).click();
  await expect(card.locator('.thoughts p')).toHaveCount(2);
  await expect(card).toContainText('Natrium (Na) hat nur ein äußeres Elektron');
  await expect.poll(picture).not.toBe(sodium);
  await card.getByRole('button', { name: 'Zurück' }).click();
  await expect(card.locator('.thoughts p')).toHaveCount(1);
  await expect.poll(picture).toBe(sodium);
  await goToStop(page, 5);
  await expect(card).toContainText('Zum Weiterlesen: LEIFIchemie');
  // While the card appears, its colours are still weak.
  await card.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)));
  expect((await new AxeBuilder({ page }).include('.card').analyze()).violations).toEqual([]);
  await card.getByRole('button', { name: 'Mehr Touren' }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('.tours')).toBeVisible();
});

test('shows the same place again after a step back in a tour', async ({ page }) => {
  await page.goto('/?intro=false#C-12');
  const start = async (name: string) => {
    await page.getByRole('button', { name: 'Touren' }).click();
    await page.locator('.tours button', { hasText: name }).click();
  };
  const card = page.locator('.card.tour');
  // The nuclide of the first stop was chosen before: the decays that lead to it are left out all the same.
  await start('Wie alt ist der Fund?');
  await expect(page.locator('#strip a[data-id]')).toHaveCount(0);
  await card.getByRole('button', { name: 'Tour beenden' }).click();
  await start('Was im Kernkraftwerk geschieht');
  await card.locator('.main').click();
  await card.locator('.main').click();
  const picture = () => page.locator('#base').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.waitForTimeout(1500);
  const uranium = await picture();
  await card.locator('.main').click();
  await expect.poll(picture).not.toBe(uranium);
  await page.waitForTimeout(900);
  await card.getByRole('button', { name: 'Zurück' }).click();
  await expect.poll(picture).toBe(uranium);
});

test('keeps the card of a tour off the map in a narrow window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 768 });
  await page.goto('/?lang=de&intro=false');
  await page.getByRole('button', { name: 'Touren' }).click();
  await page.locator('.tours button').first().click();
  const [map, card] = [(await page.locator('#map').boundingBox())!, (await page.locator('.card.tour').boundingBox())!];
  expect(map.y + map.height).toBeLessThanOrEqual(card.y);
  await page.locator('.card.tour').getByRole('button', { name: 'Tour beenden' }).click();
  await expect(page.locator('#map .cards')).toHaveCount(1);
});

test('explains technical terms on hover, and links them to Wikipedia', async ({ page }) => {
  await page.goto('/?lang=de&intro=false#U-235');
  const term = page.locator('#details .term', { hasText: 'Protonen' });
  await expect(term).toHaveAttribute('href', 'https://de.wikipedia.org/wiki/Proton');
  await term.hover();
  await expect(page.locator('.tip')).toContainText('positiv geladenes Teilchen');
  await page.getByRole('button', { name: 'Touren' }).click();
  await page.locator('.tours button').first().click();
  await expect(page.locator('.thoughts .term', { hasText: 'Atomen' })).toHaveCount(1);
});

test('leads through every tour', async ({ page }) => {
  await page.goto('/?pace=2&intro=false');
  for (let i = 0; i < 7; i++) {
    await page.getByRole('button', { name: 'Touren' }).click();
    await page.locator('.tours button').nth(i).click();
    await expect(page.locator('.card.tour')).toContainText('Station 1 von');
    while (await page.locator('.card.tour').getByRole('button', { name: 'Weiter' }).count()) await page.locator('.card.tour').getByRole('button', { name: 'Weiter' }).click();
    await page.locator('.card.tour').getByRole('button', { name: 'Zurück' }).click();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.locator('.card.tour')).toHaveCount(0);
  }
});

test('gives back the visitor’s settings after a tour, and Back ends it', async ({ page }) => {
  await page.goto('/nerd?strip=amounts&intro=false');
  await expect(page).toHaveURL(/#U-238$/);
  await page.getByRole('button', { name: 'Touren' }).click();
  await page.locator('.tours button', { hasText: 'Wo die Karte aufhört' }).click();
  const pressed = (view: string) => expect(page.locator(`#top [data-value="${view}"]`)).toHaveAttribute('aria-pressed', 'true');
  const card = page.locator('.card.tour');
  await goToStop(page, 3);
  await pressed('space');
  await card.getByRole('button', { name: 'Zurück' }).click();
  await pressed('flat');
  await card.getByRole('button', { name: 'Weiter' }).click();
  await page.goBack();
  await expect(card).toHaveCount(0);
  await pressed('table');
  await expect(page.locator('.amounts')).toBeVisible();
});

test('goes back to where the visit began', async ({ page }) => {
  await page.goto('/?intro=false');
  await page.fill('#search', 'C-14');
  await page.press('#search', 'Enter');
  await page.goBack();
  await expect(heading(page)).toHaveText('238U');
});

test('has a legal notice and a privacy policy', async ({ page }) => {
  await page.goto('/?scheme=light');
  for (const name of ['Impressum', 'Datenschutz']) {
    await page.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await page.getByRole('link', { name: 'Nuklidkarte' }).click();
    await expect(page.locator('#map')).toBeVisible();
  }
});

test('says whose site it is, in a footer that can be hidden and in a window', async ({ page }) => {
  await page.goto('/?intro=false&lang=de#C-14');
  const credits = page.locator('#credits');
  await expect(credits).toContainText('© 2026 Gunnar Hilling');
  await expect(credits.getByRole('link', { name: 'hilling.it' })).toHaveAttribute('href', 'https://hilling.it');
  await expect(credits.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/guhilling/nuclides');
  await credits.getByRole('button', { name: 'Fußzeile ausblenden' }).click();
  await expect(credits).toBeHidden();
  await expect(page.locator('#imprint')).toBeVisible();
  await page.reload();
  await expect(credits).toBeHidden();
  await page.getByRole('button', { name: 'Über diese Seite' }).click();
  const box = page.locator('#about-box');
  await expect(box).toContainText('von Haus aus Physiker');
  await expect.poll(() => box.getByRole('img', { name: 'Gunnar Hilling' }).evaluate((x: HTMLImageElement) => x.naturalWidth)).toBe(384);
  // In the middle of the page.
  const { x, y, width, height } = (await box.boundingBox())!;
  const size = page.viewportSize()!;
  expect(Math.abs(x + width / 2 - size.width / 2)).toBeLessThan(10);
  expect(Math.abs(y + height / 2 - size.height / 2)).toBeLessThan(10);
  await expect(box.locator('li')).toHaveText([/^Periodensystem: /, /^2D: .*Zerfallsreihen/, /^3D: .*Halbwertszeiten/, /^Plot: .*Nerd-Modus/]);
  expect((await new AxeBuilder({ page }).include('#about-box').analyze()).violations).toEqual([]);
  // Escape closes the window and nothing else.
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  await expect(heading(page)).toHaveAttribute('aria-label', 'Kohlenstoff-14');
  await page.getByRole('button', { name: 'Über diese Seite' }).click();
  await box.getByRole('button', { name: 'Fußzeile wieder einblenden' }).click();
  await expect(box).toBeHidden();
  await expect(credits).toBeVisible();
  await expect(credits.locator('button').first()).toBeFocused();
  // A press beside the window closes it, one on its edge does not.
  await page.getByRole('button', { name: 'Über diese Seite' }).first().click();
  const at = (await box.boundingBox())!;
  await page.mouse.click(at.x + 5, at.y + at.height / 2);
  await expect(box).toBeVisible();
  await page.mouse.click(at.x - 40, at.y);
  await expect(box).toBeHidden();
});

test('fits every chain below the map, which gives way to it', async ({ page }) => {
  for (const height of [700, 1000]) {
    await page.setViewportSize({ width: 1280, height });
    // One long, one tall, one short.
    for (const id of ['Cn-277', 'Ir-167', 'C-14']) {
      await page.goto(`/?intro=false#${id}`);
      await expect(page.locator('#strip svg.chain')).toBeVisible();
      const strip = await page.locator('#strip').evaluate((x) => [x.scrollWidth - x.clientWidth, x.scrollHeight - x.clientHeight]);
      expect(Math.max(...strip), `${id} at ${height}`).toBeLessThanOrEqual(1);
      expect((await page.locator('#map').boundingBox())!.height, `${id} at ${height}`).toBeGreaterThan(200);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    }
  }
});

test('leaves the map its room beside a long text, and scrolls what a low window cuts off', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.goto('/?intro=false&area=gold&lang=de');
  await expect(page.locator('#strip svg.chain')).toBeVisible();
  expect((await page.locator('#map').boundingBox())!.height).toBeGreaterThan(120);
  await page.setViewportSize({ width: 1280, height: 320 });
  await page.goto('/nerd?intro=false&lang=de#U-238');
  await page.getByRole('button', { name: 'Mengen über die Zeit' }).click();
  const input = page.locator('#strip input');
  await input.scrollIntoViewIfNeeded();
  await expect(input).toBeInViewport();
});

test('goes back to all areas once a nuclide elsewhere is chosen', async ({ page }) => {
  await page.goto('/?intro=false&area=gold&lang=de');
  const area = page.locator('#area h2');
  await expect(area).toBeVisible();
  // Within the area it stays.
  await page.locator('#area .chips a').last().click();
  await expect(area).toBeVisible();
  await page.fill('#search', 'He-4');
  await page.press('#search', 'Enter');
  await expect(area).toHaveCount(0);
  await expect(page.locator('#areas')).toContainText('Alle Bereiche');
  // Nor does a reload bring it back.
  await page.reload();
  await expect(page.locator('#areas')).toContainText('Alle Bereiche');
  await expect(heading(page)).toHaveAttribute('aria-label', 'Helium-4');
});

test('opens an area whose first nuclide is an isomer', async ({ page }) => {
  await page.goto('/nerd?intro=false&lang=de');
  await pick(page, '#areas', 'isomers');
  await expect(page.locator('#area h2')).toBeVisible();
});

test('starts the nerd mode with the colours of the normal one', async ({ page }) => {
  await page.goto('/nerd?intro=false&lang=en');
  await pick(page, '#colour', 'year');
  await expect(page.locator('#legend')).toContainText('1896');
  await page.reload();
  await expect(page.locator('#legend')).toContainText('Alpha');
});

test('explains the arrows of an area', async ({ page }) => {
  await page.goto('/?area=sun&lang=en');
  await expect(page.locator('#area .route')).toContainText('fuses, mostly with a proton');
  await page.getByRole('button', { name: 'Show the way' }).click();
  const card = page.locator('.card.tour');
  await expect(card).toContainText('protons collide');
  await expect(page.locator('#top [data-value="flat"]')).toHaveAttribute('aria-pressed', 'true');
  await goToStop(page, 2);
  await expect(heading(page)).toHaveText('3He');
  await card.getByRole('button', { name: 'End the tour' }).click();
  await expect(page.locator('#area')).toContainText('Nuclear fusion in the Sun');
  await expect(page.locator('#top [data-value="table"]')).toHaveAttribute('aria-pressed', 'true');
});

test('shows one thing at a time on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?intro=false&lang=en#U-238');
  await expect(page.locator('#isotopes a[aria-current]')).toHaveText('238');
  await expect(page.locator('.steps > li')).toHaveCount(15);
  await expect(page.locator('#map')).toBeHidden();
  await page.locator('#isotopes a', { hasText: '235' }).click();
  await expect(heading(page)).toHaveText('235U');
  const tabs = page.locator('#tabs');
  await tabs.getByRole('button', { name: 'Map' }).click();
  await expect(page.locator('#peek')).toContainText('U-235');
  await expect(heading(page)).toBeHidden();
  await tabs.getByRole('button', { name: 'Explore' }).click();
  await expect(page.locator('#finder')).toContainText('More on a large screen');
  await page.locator('#finder button', { hasText: 'The way to gold' }).click();
  await expect(page.locator('.card.tour')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#map')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('plays the ways to a stable nuclide', async ({ page }) => {
  await page.goto('/?intro=false&lang=en#Kr-80');
  await expect(page.locator('#strip h2')).toHaveText('Decays that lead to Kr-80');
  await expect(page.locator('#strip a[data-id="Rb-80"]')).toBeVisible();
  await page.getByRole('button', { name: 'Play the origin' }).click();
  await expect(page.locator('#now')).not.toBeEmpty();
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play the origin', { timeout: 15_000 });
});

test('waits with the chain until the arrow keys have come to rest', async ({ page }) => {
  await page.goto('/?intro=false&lang=en#U-238');
  await page.focus('#over');
  await page.keyboard.press('ArrowLeft');
  await expect(heading(page)).toHaveText('237U');
  await expect(page.locator('#strip')).toHaveClass(/stale/);
  await expect(page.locator('#strip h2')).toHaveText('U-238');
  await expect(page.locator('#strip h2')).toHaveText('U-237');
  await expect(page.locator('#strip')).not.toHaveClass(/stale/);
});

test('shows and hides the legend, and explains what is on the map', async ({ page }) => {
  await page.goto('/?intro=false&lang=en&view=flat#Fm-258');
  const legend = page.locator('#legend');
  const button = page.getByRole('button', { name: 'Legend', exact: true });
  await expect(legend).toContainText('spontaneous fission');
  await legend.getByRole('button', { name: 'Hide the legend' }).click();
  await expect(legend).toBeHidden();
  await page.reload();
  await expect(heading(page)).toHaveText('258Fm');
  await expect(legend).toBeHidden();
  await button.click();
  await expect(legend).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#details .modes li', { hasText: 'fragments' }).hover();
  await expect(page.locator('.tip')).toContainText('fragments are different every time');
  await page.locator('#strip .sign').first().hover();
  await expect(page.locator('.tip')).toContainText('splits by itself into two fragments');
  // Where the periodic table leaves no gap, it is there only when asked for, just this once.
  await page.goto('/?intro=false&lang=en&area=sun');
  await expect(page.locator('#area')).toBeVisible();
  await expect(legend).toBeHidden();
  await button.click();
  await expect(legend).toBeVisible();
});

test('explores an area', async ({ page }) => {
  await page.goto('/?intro=false');
  await pick(page, '#areas', 'technology');
  const card = page.locator('#area');
  await expect(card.locator('h2')).toHaveText('Technik und Alltag');
  await expect(card.locator('.remark')).toContainText('Rauchmelder');
  await card.getByRole('link', { name: 'Pu-238' }).click();
  await expect(card.locator('.remark')).toContainText('Voyager');
  await page.click('#top [data-value="flat"]');
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toBeEmpty();
  await expect(page.locator('#areas')).toHaveAttribute('value', '');
  await page.goto('/?area=halo&lang=en');
  await expect(card.locator('h2')).toHaveText('Halo nuclei');
  await expect(heading(page)).toHaveText('11Li');
  await card.getByRole('link', { name: 'He-6' }).click();
  await page.goBack();
  await expect(heading(page)).toHaveText('11Li');
  await expect(page.locator('#now')).toBeEmpty();
});

test('has a nerd mode with an address of its own, and remembers it', async ({ page }) => {
  await page.goto('/?intro=false#Tc-99');
  const nerdMode = page.getByRole('button', { name: 'Nerd-Modus' });
  // What only the nerd mode offers.
  const extras = [page.getByRole('button', { name: 'Einstellungen' }), page.locator('#colour')];
  for (const extra of extras) await expect(extra).toHaveCount(0);
  for (const title of ['Entsteht aus', 'Elektroneneinfang']) await expect(page.locator('#details')).not.toContainText(title);
  await expect(page.locator('#details')).not.toContainText('Bindungsenergie');
  await expect(page.locator('[role=option][data-value="halo"]')).toHaveCount(0);
  await nerdMode.click();
  await expect(page).toHaveURL(/\/nerd\?intro=false#Tc-99$/);
  await expect(nerdMode).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#details')).toContainText('Bindungsenergie');
  for (const extra of extras) await expect(extra).toBeVisible();
  await expect(page.locator('#details')).toContainText('Entsteht aus');
  await pick(page, '#colour', 'binding');
  await pick(page, '#areas', 'halo');
  // The plain address leads back to the mode chosen last.
  await page.goto('/#U-238');
  await expect(page).toHaveURL(/\/nerd#U-238$/);
  await expect(page.locator('#colour')).toHaveAttribute('value', 'decay');
  await pick(page, '#areas', 'halo');
  await nerdMode.click();
  await expect(page).toHaveURL(/:\d+\/#Li-11$/);
  await expect(page.locator('#area')).toBeEmpty();
  await expect(page.locator('#colour')).toHaveCount(0);
  await expect(page.locator('.legend')).toContainText('Alpha');
  await page.reload();
  await expect(nerdMode).toHaveAttribute('aria-pressed', 'false');
  // A link leads to the nerd mode, but does not choose it for good.
  await page.goto('/nerd#U-238');
  await expect(nerdMode).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/#U-238');
  await expect(nerdMode).toHaveAttribute('aria-pressed', 'false');
});

test('picks from a menu by keyboard', async ({ page }) => {
  await page.goto('/?intro=false');
  await page.focus('#areas');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.keyboard.type('medi');
  await page.keyboard.press('Enter');
  await expect(page.locator('#area h2')).toHaveText('Medizin');
  await expect(page.locator('#areas')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(page.locator('#search')).toBeFocused();
  // Esc closed only the menu.
  await expect(page.locator('#area h2')).toHaveText('Medizin');
});

for (const lang of ['de', 'en']) {
  test(`has all controls of the nerd mode in one row: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/nerd?intro=false&lang=${lang}`);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.locator('#top').evaluate((top) => top.getBoundingClientRect().height)).toBeLessThan(80);
  });
}

test('plays by the space bar, and leaves it to whatever was reached by Tab', async ({ page }) => {
  await page.goto('/?intro=false&view=table#Ra-226');
  await page.click('#top [data-value="flat"]');
  await page.keyboard.press('Space');
  await expect(page.locator('#now')).toContainText('Ra-226');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Zerfall anhalten');
  await page.keyboard.press('Space');
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Zerfall abspielen');
  await page.focus('#search');
  await page.keyboard.press('Space');
  await expect(page.locator('#search')).toHaveValue(' ');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('#panel')).toBeVisible();
});

test('changes between light and dark, in both modes alike', async ({ page }) => {
  await page.goto('/?intro=false');
  await page.emulateMedia({ colorScheme: 'dark' });
  const scheme = page.getByRole('button', { name: /^Farbschema/ });
  await expect(scheme).toHaveAccessibleName('Farbschema: dunkel');
  await scheme.click();
  await expect(scheme).toHaveAccessibleName('Farbschema: automatisch');
  await scheme.click();
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light');
  for (let i = 0; i < 2; i++) {
    await page.click('#nerd');
    await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light');
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light');
});

test('gives a chosen area more room in the periodic table', async ({ page }) => {
  await page.goto('/?intro=false&scheme=dark');
  // How much of the map is in the blue of the cards and of the tiles, and not grey.
  const share = () => page.locator('#base').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let coloured = 0;
    for (let i = 0; i < data.length; i += 4) if (Math.max(data[i]!, data[i + 1]!, data[i + 2]!) - Math.min(data[i]!, data[i + 1]!, data[i + 2]!) > 40) coloured++;
    return coloured / (data.length / 4);
  });
  const all = await share();
  await pick(page, '#areas', 'medicine');
  await expect.poll(share).toBeLessThan(all / 2);
  await pick(page, '#areas', '');
  await expect.poll(share).toBeCloseTo(all, 1);
});

test('explains the buttons at the top after a rest', async ({ page }) => {
  await page.goto('/?intro=false');
  const tip = page.locator('.tip');
  await page.focus('#search');
  await page.keyboard.press('Shift+Tab');
  await expect(tip).toHaveText(/Medizin/);
  await page.keyboard.press('Enter');
  await expect(tip).toBeHidden();
  await page.keyboard.press('Escape');
  await page.hover('#nerd');
  await expect(tip).toBeHidden();
  await expect(tip).toHaveText(/Bindungsenergie/);
  await expect(tip).toBeVisible();
  await page.mouse.move(600, 400);
  await expect(tip).toBeHidden();
  await expect(page.locator('#top :is(button, input):not([data-tip])')).toHaveCount(0);
});

test('speaks English', async ({ page }) => {
  await page.goto('/#U-235');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('#details')).toContainText('704 million years');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('offers the chain and the amounts in both modes, at the same place', async ({ page }) => {
  await page.goto('/?intro=false&lang=de#Ho-170');
  const [strip, amounts] = [page.locator('#strip'), page.getByRole('button', { name: 'Mengen über die Zeit' })];
  const places = () => page.evaluate(() => ['#map', '#strip', '#strip .nav'].map((x) => JSON.stringify(document.querySelector(x)!.getBoundingClientRect())));
  await expect(strip.locator('h2')).toHaveText('Ho-170');
  const before = await places();
  await page.locator('#nerd').click();
  await expect(page.locator('#colour')).toBeVisible();
  expect(await places()).toEqual(before);
  await page.locator('#nerd').click();
  expect(await places()).toEqual(before);
  await amounts.click();
  await expect(strip.locator('.amounts')).toBeVisible();
  await expect(strip.locator('h2')).toHaveText('Ho-170');
  // The choice holds in the other mode and after a reload.
  await page.locator('#nerd').click();
  await expect(strip.locator('.amounts')).toBeVisible();
  await page.reload();
  await expect(amounts).toHaveAttribute('aria-pressed', 'true');
  // A stable nuclide has no amounts, but the choice stays in place.
  await page.goto('/#N-14');
  await expect(strip.locator('h2')).toHaveText('Zerfälle, die zu N-14 führen');
  await expect(amounts).toBeDisabled();
});

test('moves by the keys of vi in the nerd mode', async ({ page }) => {
  await page.goto('/?intro=false&lang=de&view=flat#U-238');
  await page.keyboard.press('h');
  await expect(heading(page)).toHaveText('238U');
  await page.goto('/nerd?intro=false&lang=de&view=flat#U-238');
  const type = async (keys: string, expected: string) => {
    for (const key of keys) await page.keyboard.press(key);
    await expect(heading(page)).toHaveText(expected);
  };
  await type('h', '237U');
  await type('10h', '227U');
  await type('u', '237U');
  await type('u', '238U');
  await type('j', '237Pa');
  await type('k', '238U');
  await type('w', '237Np');
  await type('b', '238U');
  await type('43G', '97Tc');
  await type('w', '102Ru');
  await type('0', '102Ru');
  await type('/', '102Ru');
  await expect(page.locator('#search')).toBeFocused();
  await page.keyboard.type('gold');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('197Au');
  await page.locator('#over').focus();
  await page.keyboard.type(':help me');
  await page.keyboard.press('Enter');
  await expect(page.locator('.vi-line')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.vi-line')).toHaveCount(0);
  await page.keyboard.type(':Tc-99m');
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('99mTc');
  await page.keyboard.press('?');
  await expect(page.locator('#vi-keys')).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.keyboard.type(':q');
  await page.keyboard.press('Enter');
  await expect(page.locator('#nerd')).toHaveAttribute('aria-pressed', 'false');
  // They can be turned off.
  await page.goto('/nerd?intro=false&lang=de&view=flat&vi=false#U-238');
  await page.keyboard.press('h');
  await page.keyboard.press(':');
  await expect(page.locator('.vi-line')).toHaveCount(0);
  await expect(heading(page)).toHaveText('238U');
});

test('tells search engines what it is, not where it happened to start', async ({ page, request }) => {
  await page.goto('/?intro=false');
  await expect(page.locator('#strip svg.chain')).toBeVisible();
  await expect(page).toHaveTitle('Nuklidkarte mit Zerfallsreihen · Chart of nuclides');
  expect(JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)).toMatchObject({ '@type': 'WebApplication' });
  await page.goto('/?lang=de#Tc-99');
  await expect(page).toHaveTitle('Tc-99 · Nuklidkarte');
  expect(await (await request.get('/robots.txt')).text()).toContain('https://nuclides.hilling.it/sitemap.xml');
  expect((await request.get('/sitemap.xml')).headers()['content-type']).toContain('xml');
});

test('plots any two properties, in the nerd mode', async ({ page }) => {
  await page.goto('/?intro=false&lang=de#Fe-56');
  await expect(page.locator('#top [data-value="plot"]')).toHaveCount(0);
  await page.goto('/nerd?intro=false&lang=de#Fe-56');
  await page.locator('#top [data-value="plot"]').click();
  await expect(page.locator('#axes')).toContainText('Nickel und Eisen');
  await pick(page, '#preset', 'shells');
  await expect(page.locator('#plotX')).toHaveAttribute('value', 'n');
  await expect(page.locator('#plotY')).toHaveAttribute('value', 's2n');
  await pick(page, '#plotX', 'z');
  await expect(page.locator('#preset')).toHaveAttribute('value', '');
  // Nothing is known of the neutrons a lone proton does not have.
  await expect(page.locator('#missing')).toBeEmpty();
  await page.keyboard.type(':H-1');
  await page.keyboard.press('Enter');
  await expect(page.locator('#missing')).toContainText('H-1 fehlt hier');
  await page.keyboard.type(':Fe-56');
  await page.keyboard.press('Enter');
  await page.locator('#bars').click();
  await expect(page.locator('#plotFront')).toBeVisible();
  await pick(page, '#plotBack', 'none');
  await expect(page.locator('#plotBack')).toHaveAttribute('value', 'none');
  expect((await new AxeBuilder({ page }).include('#axes').analyze()).violations).toEqual([]);
  // The normal mode has no plot to go back to.
  await page.locator('#nerd').click();
  await expect(page.locator('#axes')).toBeHidden();
  await expect(page.locator('#top [data-value="table"]')).toHaveAttribute('aria-pressed', 'true');
});

test('finds the nuclide under the pointer in the plot', async ({ page }) => {
  await page.goto('/nerd?intro=false&lang=de&view=plot&predicted=false#U-238');
  const map = (await page.locator('#over').boundingBox())!;
  // The top of the curve is iron and nickel, whatever the size.
  let found = '';
  for (let y = 60; y < map.height && !found; y += 3) {
    await page.mouse.click(map.x + 74 + (map.width - 136) * 0.19, map.y + y);
    const id = await page.evaluate(() => location.hash);
    if (id !== '#U-238') found = id;
  }
  expect(found).toMatch(/#(Mn|Fe|Co|Ni)-\d+$/);
});

test('shows the periodic table in characters, and what an element is on a key', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const copied = async () => {
    await page.keyboard.press('y');
    await expect(page.locator('#copy')).toContainText('Kopiert');
    return page.evaluate(() => navigator.clipboard.readText());
  };
  await page.goto('/?intro=false&lang=de#Fe-56');
  await expect(page.locator('#ascii')).toHaveCount(0);
  await page.goto('/nerd?intro=false&lang=de#Fe-56');
  await page.locator('#ascii').click();
  await expect(page.locator('#terminal')).toContainText('Fe-56  stabil');
  await expect(page.locator('#details')).toBeHidden();
  await page.waitForTimeout(600);
  expect(await copied()).toMatch(/K +Ca Sc[^]*56#/);
  // Right goes to the next element; its isotopes come only after a while.
  await page.locator('#over').focus();
  await page.keyboard.press('l');
  await expect(page.locator('#terminal')).toContainText('Co-59');
  expect(await copied()).not.toContain('59#');
  await page.waitForTimeout(600);
  expect(await copied()).toContain('59#');
  await page.keyboard.press('n');
  await expect(page.locator('#terminal')).toContainText('Co-60');
  const sheet = page.locator('#sheet');
  await page.keyboard.press('i');
  await expect(sheet).toContainText('Cobalt');
  await expect(sheet).toContainText('Ni-60');
  await expect(sheet.getByRole('img')).toContainText('@');
  expect((await new AxeBuilder({ page }).include('#map').analyze()).violations).toEqual([]);
  await page.keyboard.press('i');
  await expect(sheet).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(sheet).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(sheet).toBeHidden();
  await page.keyboard.type(':ascii');
  await page.keyboard.press('Enter');
  await expect(page.locator('#terminal')).toBeHidden();
  await expect(heading(page)).toBeVisible();
});

test('shows the chart in characters, keeps the choice in sight, and gives way to 3D', async ({ page }) => {
  await page.goto('/nerd?intro=false&lang=de&ascii=true&view=flat#U-238');
  await page.waitForTimeout(900);
  const map = (await page.locator('#over').boundingBox())!;
  // The chosen nuclide is in the middle at first; a click there describes it.
  const middle = { x: map.x + map.width / 2, y: map.y + map.height / 2 };
  await page.mouse.click(middle.x, middle.y);
  await expect(page.locator('#sheet')).toContainText('U-238  Uran');
  await page.keyboard.press('Escape');
  await page.keyboard.type(':H-3');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  await page.mouse.click(middle.x, middle.y);
  await expect(page.locator('#sheet')).toContainText('H-3  Wasserstoff');
  await page.locator('#top [data-value="space"]').click();
  await expect(page.locator('#terminal')).toBeHidden();
  await expect(page.locator('#top [data-value="space"]')).toHaveAttribute('aria-pressed', 'true');
});

test('has a picture for links to it, of the size it promises', async ({ page }) => {
  await page.goto('/impressum.html');
  const size = await page.evaluate(async () => {
    const { head } = new DOMParser().parseFromString(await (await fetch('/')).text(), 'text/html');
    const tag = (name: string) => head.querySelector(`[property="og:${name}"]`)!.getAttribute('content')!;
    const picture = new Image();
    picture.src = new URL(tag('image')).pathname;
    await picture.decode();
    return { promised: [tag('image:width'), tag('image:height')].map(Number), real: [picture.naturalWidth, picture.naturalHeight] };
  });
  expect(size.real).toEqual(size.promised);
});

test('has text files for the terminal', async ({ request }) => {
  expect(await (await request.get('/txt/Tc-99')).text()).toContain('211.100');
  expect(await (await request.get('/txt/chart')).text()).toMatch(/92 U a+/);
});

test('shows amounts over time', async ({ page }) => {
  await page.goto('/?strip=amounts#Mo-99');
  await expect(page.locator('.amounts polyline')).toHaveCount(4);
  await page.locator('.amounts input').fill('0');
  await expect(page.locator('.amounts li').first()).toHaveText(/Mo-99(100|99,99)/);
});

for (const width of [390, 1280, 1920, 2560]) {
  test(`does not scroll sideways at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#U-238');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const [scheme, view] of [['light', 'flat'], ['dark', 'table']]) {
  test(`is accessible: ${scheme}`, async ({ page }) => {
    await page.goto(`/nerd?scheme=${scheme}&view=${view}#Bi-212`);
    await page.getByRole('button', { name: 'Einstellungen' }).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(' | ')}`)).toEqual([]);
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  const swipe = (page: Page, from: number, to: number) =>
    page.evaluate(([a, b]) => {
      const target = document.querySelector('#details h2, #details')!;
      const at = (x: number) => [new Touch({ identifier: 1, target, clientX: x, clientY: 400 })];
      target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: at(a!), changedTouches: at(a!) }));
      target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: at(b!) }));
    }, [from, to]);

  test('swipes to the isotope beside', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    await swipe(page, 300, 150);
    await expect(heading(page)).toHaveText('239U');
    await swipe(page, 150, 300);
    await swipe(page, 150, 300);
    await expect(heading(page)).toHaveText('237U');
  });

  test('goes back through the pages, to the place each was left at', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    const tabs = page.locator('#tabs');
    await page.evaluate(() => scrollTo(0, 500));
    await tabs.getByRole('button', { name: 'Map' }).click();
    await expect(page.locator('#map')).toBeVisible();
    await tabs.getByRole('button', { name: 'Explore' }).click();
    await page.locator('#finder button', { hasText: 'The way to gold' }).click();
    await goToStop(page, 2);
    await page.goBack();
    await expect(page.locator('#finder')).toBeVisible();
    await expect(page.locator('.card.tour')).toHaveCount(0);
    await page.goBack();
    await expect(page.locator('#map')).toBeVisible();
    await page.goBack();
    await expect(heading(page)).toHaveText('238U');
    await expect(heading(page)).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(500);
    await page.goForward();
    await expect(page.locator('#map')).toBeVisible();
  });

  test('takes one step for a search from another page', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    await page.locator('#tabs').getByRole('button', { name: 'Explore' }).click();
    await page.locator('#search').fill('Co-60');
    await page.locator('#search').press('Enter');
    await expect(heading(page)).toHaveText('60Co');
    await page.goBack();
    await expect(page.locator('#finder')).toBeVisible();
  });

  test('moves along with the decay it plays', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    await page.locator('#play').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await expect(page.locator('.steps .here')).toBeInViewport();
  });

  test('has a way out of the nerd mode', async ({ page }) => {
    await page.goto('/nerd?intro=false&lang=en#U-238');
    await page.locator('#tabs').getByRole('button', { name: 'Explore' }).click();
    await expect(page.locator('#finder h2', { hasText: 'nerdier' })).toBeVisible();
    await page.getByRole('button', { name: 'Leave the nerd mode' }).click();
    await expect(page).toHaveURL(/localhost:\d+\/\?/);
    await expect(page.locator('#finder h2', { hasText: 'nerdier' })).toHaveCount(0);
  });

  test('is accessible on every page', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    for (const name of ['Nuclide', 'Map', 'Explore']) {
      await page.locator('#tabs').getByRole('button', { name }).click();
      // The row of isotopes is taken for links that skip to a part of the page.
      const { violations } = await new AxeBuilder({ page }).disableRules('skip-link').analyze();
      expect(violations.map(({ id, nodes }) => `${name}, ${id}: ${nodes.map(({ target }) => target).join(' | ')}`)).toEqual([]);
    }
  });

  test('keeps the map between the bars on the smallest phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/?intro=false#U-238');
    await page.locator('#tabs').getByRole('button', { name: 'Karte' }).click();
    const [peek, tabs] = [(await page.locator('#peek').boundingBox())!, (await page.locator('#tabs').boundingBox())!];
    expect(peek.y + peek.height).toBeLessThanOrEqual(tabs.y + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test('shows a tour beside the map when held sideways', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/?intro=false&lang=en#U-238');
    await page.locator('#tabs').getByRole('button', { name: 'Explore' }).click();
    await page.locator('#finder button', { hasText: 'The way to gold' }).click();
    const [map, card] = [(await page.locator('#map').boundingBox())!, (await page.locator('.card.tour').boundingBox())!];
    expect(map.x + map.width).toBeLessThanOrEqual(card.x);
    expect(map.height).toBeGreaterThan(200);
  });

  test('shows the last thought of a tour above its links', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/?lang=de&intro=false');
    await page.getByRole('button', { name: 'Entdecken' }).click();
    await page.getByRole('button', { name: /wozu zwei Karten/ }).click();
    const card = page.locator('.card.tour');
    while (await card.locator('.main').textContent() === 'Weiter') await card.locator('.main').click();
    await expect(card.locator('.thoughts p').last()).toBeInViewport({ ratio: 0.95 });
  });

  test('leaves the map its room beside a long text on a short phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 530 });
    await page.goto('/?area=gold&lang=en');
    expect((await page.locator('#map').boundingBox())!.height).toBeGreaterThan(120);
    await page.locator('#area .way').click();
    await expect(page.locator('.card.tour .main')).toBeInViewport({ ratio: 1 });
    expect((await page.locator('#map').boundingBox())!.height).toBeGreaterThan(90);
  });

  test('stays at the top while the first series plays by itself', async ({ page }) => {
    await page.goto('/?lang=en');
    await expect(page.locator('#now')).not.toBeEmpty();
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('ends a tour when another nuclide is chosen on its page', async ({ page }) => {
    await page.goto('/?intro=false&lang=en#U-238');
    const tabs = page.locator('#tabs');
    await tabs.getByRole('button', { name: 'Explore' }).click();
    await page.locator('#finder button', { hasText: 'The way to gold' }).click();
    await tabs.getByRole('button', { name: 'Nuclide' }).click();
    await swipe(page, 150, 300);
    await expect(heading(page)).toHaveText('77Ni');
    await tabs.getByRole('button', { name: 'Map' }).click();
    await expect(page.locator('#peek')).toContainText('Ni-77');
    await expect(page.locator('.card.tour')).toHaveCount(0);
  });

  test('becomes the page of a large screen and back', async ({ page }) => {
    await page.goto('/?intro=false&lang=en&view=flat#U-238');
    await page.locator('#tabs').getByRole('button', { name: 'Explore' }).click();
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const id of ['#map', '#details', '#strip', '#timeline']) await expect(page.locator(id)).toBeVisible();
    await expect(page.locator('#tabs')).toBeHidden();
    await expect(page.locator('#finder')).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('#finder')).toBeVisible();
    await expect(page.locator('#map')).toBeHidden();
  });
});
