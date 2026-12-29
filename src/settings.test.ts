import { expect, it } from 'vitest';
import { isFirstVisit, nextScheme, OPTIONS, PANEL, PLAIN, plain, readSettings } from './settings.ts';
import { TEXTS } from './content/texts.ts';

it('starts with the first option of each, in the browser’s language', () => {
  const settings = readSettings(null, '', ['fr-FR', 'de-AT', 'en']);
  expect(settings).toMatchObject({ view: 'table', scheme: 'dark', colour: 'decay', stops: true, lang: 'de' });
  expect(readSettings(null, '', ['fr']).lang).toBe('en');
});

it('puts the address before what was stored, and ignores nonsense', () => {
  const settings = readSettings('{"view":"space","colour":"pink","gone":1}', '?view=flat&stops=false&lang=xx&constructor=1', ['de']);
  expect(settings).toMatchObject({ view: 'flat', colour: 'decay', stops: false, lang: 'de' });
  expect(settings).not.toHaveProperty('gone');
  expect(readSettings('{broken', '', ['de']).view).toBe('table');
  expect(readSettings('null', '', ['de']).view).toBe('table');
});

it('has a name in both languages for every setting and option in the panel', () => {
  for (const key of Object.values(PANEL).flat()) {
    for (const lang of ['de', 'en'] as const) {
      expect(TEXTS[lang].settings[key], `${lang} ${key}`).toBeTruthy();
      for (const option of OPTIONS[key]) {
        if (typeof option === 'string') expect(TEXTS[lang].options, `${lang} ${key}.${option}`).toHaveProperty([`${key}.${option}`]);
      }
    }
  }
});

it('keeps to the defaults of what the normal mode does not offer, unless the address asks', () => {
  const chosen = readSettings('{"magic":false,"colour":"binding","pace":"2"}', '', ['de']);
  expect(plain(chosen, '')).toEqual(readSettings(null, '', ['de']));
  const asked = readSettings(null, '?magic=false&colour=binding', ['de']);
  expect(plain(asked, '?magic=false&colour=binding')).toMatchObject({ magic: false, colour: 'binding' });
  expect(plain(readSettings('{"view":"space"}', '', ['en']), '')).toMatchObject({ view: 'space', lang: 'en' });
  // Nothing the normal mode keeps would need the settings it does not have.
  for (const key of PLAIN) expect(Object.values(PANEL).flat()).not.toContain(key);
});

it('goes round the schemes like the button of hilling.it', () => {
  expect(['auto', 'dark', 'light'].map((x) => nextScheme(x as 'auto', false))).toEqual(['dark', 'light', 'auto']);
  expect(['auto', 'light', 'dark'].map((x) => nextScheme(x as 'auto', true))).toEqual(['light', 'dark', 'auto']);
});

it('starts with the kinds of decay, whatever was looked at before', () => {
  expect(readSettings('{"colour":"year","tiles":"contrast","cards":"grey","divided":false,"pace":"2"}', '', ['de'])).toMatchObject({ colour: 'decay', tiles: 'classic', cards: 'blue', divided: true, pace: '2' });
  expect(readSettings('{"colour":"year"}', '?colour=life', ['de']).colour).toBe('life');
});

it('takes a visit for the first one only without stored settings, and without any in the address', () => {
  expect(isFirstVisit(null, '')).toBe(true);
  expect(isFirstVisit(null, '?fbclid=123')).toBe(true);
  expect(isFirstVisit(null, '?lang=en')).toBe(false);
  expect(isFirstVisit('{}', '')).toBe(false);
});
