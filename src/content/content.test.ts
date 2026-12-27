import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SYMBOLS } from '../model/elements.ts';
import { ELEMENTS, discoverers } from './elements.ts';
import events from './events.json';
import previews from '../data/previews.json';
import { isUsable } from '../../tools/previews.ts';
import { ARTICLES, type Previews } from './previews.ts';
import { TOURS } from './tours.ts';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';

it('has all elements, in both languages', () => {
  expect(ELEMENTS.map(({ symbol }) => symbol)).toEqual(SYMBOLS);
  for (const { symbol, name, properties, uses, year, by } of ELEMENTS) {
    for (const text of [name, properties, uses]) expect(text.de && text.en, symbol).toBeTruthy();
    expect(year === null, symbol).toBe(by === '');
    expect(discoverers(by, 'en')).not.toMatch(/ und |Kollegen/);
  }
});

it('has events in both languages, in order, each with a source', () => {
  expect(events.map(({ year }) => year)).toEqual(events.map(({ year }) => year).sort((a, b) => a - b));
  for (const { kind, de, en, source } of events) {
    expect(['science', 'nobel', 'world']).toContain(kind);
    expect(de.title && de.text && en.title && en.text).toBeTruthy();
    expect(source).toMatch(/^https:\/\//);
  }
});

it('has a preview with author and licence for every element and event', () => {
  const names = [...ELEMENTS.map(({ name }) => ARTICLES[name.en] ?? name.en), ...events.map(({ article }) => article)];
  expect(new Set(names)).toEqual(new Set(Object.keys(previews)));
  for (const [name, { de, en, picture }] of Object.entries(previews as Previews)) {
    for (const article of [de, en]) if (article) expect(article.text && article.url.startsWith('https://'), name).toBeTruthy();
    if (!picture) continue;
    expect(isUsable(picture.licence) && picture.source, name).toBeTruthy();
    expect(/^(public domain|cc0)$/i.test(picture.licence) || (picture.author && picture.licenceUrl), name).toBeTruthy();
    for (const size of ['', '@2x']) expect(existsSync(`src/previews/${picture.file}${size}.jpg`), name).toBe(true);
  }
});

it('has tours that only visit nuclides there are, and play only what decays', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  for (const { steps, title, sources } of TOURS) {
    expect(sources.length).toBeGreaterThan(0);
    for (const [, url] of sources) expect(url).toMatch(/^https:/);
    expect(title.de && title.en).toBeTruthy();
    for (const { id, play, de, en } of steps) {
      expect(chart.get(id), id).toBeDefined();
      expect(de && en).toBeTruthy();
      if (play) expect(chart.branches(chart.get(id)!).length, id).toBeGreaterThan(0);
    }
  }
});
