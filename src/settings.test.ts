import { expect, it } from 'vitest';
import { OPTIONS, PANEL, readSettings } from './settings.ts';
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
