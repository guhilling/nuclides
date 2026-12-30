import { expect, it } from 'vitest';
import { AREAS } from './areas.ts';
import { ELEMENTS } from './elements.ts';
import events from './events.json';
import { GLOSSARY, termsIn } from './glossary.ts';
import { TEXTS } from './texts.ts';
import { TOURS } from './tours.ts';

const read = (text: string, lang: 'de' | 'en') => termsIn(text, lang).map((part) => (typeof part === 'string' ? part : `[${part.word}|${part.entry.article}]`)).join('');

it('finds the terms in a text, each once, the longer before the shorter', () => {
  expect(read('Kerne mit magischen Zahlen: Der Kern hat mehr Neutronen.', 'de')).toBe('[Kerne|Atomkern] mit [magischen Zahlen|Magische Zahl (Physik)]: Der Kern hat mehr [Neutronen|Neutron].');
  expect(read('A chain reaction needs neutrons, a neutron star has them.', 'en')).toBe('A [chain reaction|Nuclear chain reaction] needs [neutrons|Neutron], a [neutron star|Neutron star] has them.');
});

it('finds terms at the beginning of a sentence, too', () => {
  expect(read('Neutron stars merge. Half-life', 'en')).toBe('[Neutron stars|Neutron star] merge. [Half-life|Half-life]');
});

it('leaves words alone that only contain a term', () => {
  for (const text of ['Kernkraftwerk', 'Elementarteilchen', 'Thoriumatom', 'Atomuhren', 'Kern-Physik']) expect(read(text, 'de')).toBe(text);
});

it('explains a term once across several texts', () => {
  const seen = new Set<never>();
  termsIn('Ein Proton', 'de', seen);
  expect(termsIn('Noch ein Proton', 'de', seen)).toEqual(['Noch ein Proton']);
});

it('explains nothing that no text uses', () => {
  for (const lang of ['de', 'en'] as const) {
    const t = TEXTS[lang];
    const texts = [
      ...TOURS.flatMap(({ steps }) => steps.map((step) => step[lang])),
      ...AREAS.flatMap((area) => [area.text[lang], ...(area.items ?? []).map((item) => item[lang === 'de' ? 1 : 2])]),
      ...events.map((event) => event[lang].text),
      ...ELEMENTS.flatMap(({ properties, uses }) => [properties[lang], uses[lang]]),
      t.halfLife, t.binding, t.spin, t.isomers, t.decays,
    ];
    const used = new Set(texts.flatMap((text) => termsIn(text, lang)).flatMap((part) => (typeof part === 'string' ? [] : [part.entry])));
    expect(GLOSSARY.map((entry) => entry[lang]).filter((entry) => !used.has(entry)).map(({ article }) => article), lang).toEqual([]);
  }
});
