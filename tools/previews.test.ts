import { expect, it } from 'vitest';
import { authorOf, doubtOf, isUsable, plain, shorten } from './previews.ts';

it('takes only licences for which naming the author and the licence is enough', () => {
  for (const licence of ['CC0', 'CC BY 3.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0 de', 'Public domain']) expect(isUsable(licence), licence).toBe(true);
  for (const licence of ['', 'GFDL', 'GFDL 1.2', 'GPL', 'CC BY-NC 2.0', 'CC BY-ND 4.0', 'Fair use', 'Attribution']) expect(isUsable(licence), licence).toBe(false);
});

it('reads the author out of the HTML', () => {
  expect(plain('Alchemist-hp ( <a>talk</a>) ( <a>www.x.de</a>)')).toBe('Alchemist-hp (www.x.de)');
  expect(plain('<b>Unknown author</b><i>Unknown author</i>')).toBe('');
  expect(plain('<a href="//x">Jurii</a> &amp;  <span>B&#39;s</span>, 2009')).toBe("Jurii & B's, 2009");
});

it('shortens at the end of a sentence', () => {
  expect(shorten('Im Periodensystem steht es in der 7. Periode. Es ist selten.', 'de', 50)).toBe('Im Periodensystem steht es in der 7. Periode.');
  expect(shorten('Sir J. J. Thomson was a physicist. He found the electron.', 'en', 40)).toBe('Sir J. J. Thomson was a physicist.');
  expect(shorten('Radon [ˈʁaːdɔn], auch: [ʁaˈdoːn] ist ein Element.', 'de')).toBe('Radon ist ein Element.');
  expect(shorten('Robert Boyle (; 25 January 1627 – 31 December 1691) was a chemist.', 'en')).toBe('Robert Boyle (25 January 1627 – 31 December 1691) was a chemist.');
  expect(shorten('Dmitri Mendelejew (russisch Дмитрий; * 27. Januarjul. / 8. Februar 1834greg. in Tobolsk; † 1907) war ein Chemiker.', 'de')).toBe(
    'Dmitri Mendelejew (* 27. Januar jul. / 8. Februar 1834 greg. in Tobolsk; † 1907) war ein Chemiker.',
  );
  expect(shorten('Quarks ( oder) sind Teilchen. Silicon (, SILL-ih-kən) is one (CP-1).', 'en')).toBe('Quarks sind Teilchen. Silicon is one (CP-1).');
  expect(shorten('Schwefel (über mittelhochdeutsch swëbel von althochdeutsch swëbal (alt); lateinisch sulpur) ist gelb.', 'de')).toBe('Schwefel ist gelb.');
  expect(shorten('It opened in 1825. Then it grew.', 'en', 20)).toBe('It opened in 1825.');
  expect(shorten('One long sentence stays whole.', 'en', 5)).toBe('One long sentence stays whole.');
});

it('doubts what is in the public domain in one country only', () => {
  expect(doubtOf('PD-old missing SDC copyright status|PD Sweden')).toBe('PD Sweden');
  for (const category of ['PD-RU-exempt (stamps)', 'PD-AM-exempt (stamps)', 'PD Italy (20 years after creation)', 'PD France', 'PD US not renewed', 'PD US no notice']) expect(doubtOf(category), category).toBe(category);
  for (const category of ['PD US DOE', 'PD NASA', 'PD-old-70-expired', 'PD-self', 'CC-BY-4.0', '']) expect(doubtOf(category), category).toBeNull();
});

it('takes no licence for the name of an author', () => {
  expect(authorOf('GFDL', 'Marco Cardin')).toBe('Marco Cardin');
  expect(authorOf('Robin Müller', 'someone')).toBe('Robin Müller');
  expect(authorOf('', 'Harp')).toBe('Harp');
  expect(plain('Not Mentioned')).toBe('');
});
