import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SYMBOLS } from '../model/elements.ts';
import { ELEMENTS, discoverers } from './elements.ts';
import events from './events.json';
import previews from '../data/previews.json';
import { isUsable } from '../../tools/previews.ts';
import { ARTICLES, type Previews } from './previews.ts';
import { AREAS, membersOf } from './areas.ts';
import { TOURS } from './tours.ts';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import type { Nuclide } from '../model/nuclide.ts';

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
    expect(picture.author, name).not.toMatch(/^(gfdl|unspecified|not mentioned|own work|unknown.*)$/i);
    expect(isUsable(picture.licence) && picture.source, name).toBeTruthy();
    expect(/^(public domain|cc0)$/i.test(picture.licence) || (picture.author && picture.licenceUrl), name).toBeTruthy();
    for (const size of ['', '@2x']) expect(existsSync(`src/previews/${picture.file}${size}.jpg`), name).toBe(true);
  }
});

it('has tours that only visit nuclides there are, and play only what decays', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  for (const { steps: stops, title, sources, area } of TOURS) {
    expect(sources.length).toBeGreaterThan(0);
    for (const [, url] of sources) expect(url).toMatch(/^https:/);
    expect(title.de && title.en).toBeTruthy();
    for (const { id, play, way, de, en } of stops) {
      expect(chart.get(id), id).toBeDefined();
      expect(de && en).toBeTruthy();
      const steps = AREAS.find((x) => x.id === area)?.route?.steps.map(([from, to]) => `${from}>${to}`) ?? [];
      if (area) expect(steps.length, area).toBeGreaterThan(0);
      for (const ends of way ?? []) expect(steps).toContain(ends.join('>'));
      if (play) expect(chart.branches(chart.get(id)!).length, id).toBeGreaterThan(0);
    }
  }
});

it('has ways only between nuclides of the area, and names as decays only what decays', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  for (const area of AREAS) {
    const members = membersOf(area, chart);
    for (const [from, to, kind] of area.route?.steps ?? []) {
      const [a, b] = [chart.get(from)!, chart.get(to)!];
      expect(members.includes(a) && members.includes(b), `${from} → ${to}`).toBe(true);
      // The data goes from boron-8 straight to helium, without naming beryllium-8.
      if (kind === 'decay' && from !== 'B-8') expect(chart.branches(a).map((x) => x.to?.id), from).toContain(to);
    }
  }
  const gold = AREAS.find(({ id }) => id === 'gold')!;
  expect(chart.flow(chart.get(gold.start)!).nuclides.at(-1)?.id).toBe('Au-197');
});

it('has areas in both languages, with a start of their own and only nuclides there are', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  expect(new Set(AREAS.map(({ id }) => id)).size).toBe(AREAS.length);
  for (const area of AREAS) {
    for (const text of [area.title, area.text, area.article]) expect(text.de && text.en, area.id).toBeTruthy();
    for (const [id, de, en] of area.items ?? []) {
      expect(chart.get(id), id).toBeDefined();
      expect(de && en, id).toBeTruthy();
    }
    const start = chart.get(area.start)!;
    const members = membersOf(area, chart);
    expect(members.length, area.id).toBeGreaterThan(4);
    expect(members.some(({ z, n }) => z === start.z && n === start.n), area.id).toBe(true);
  }
});

it('puts nuclides into the areas they belong to', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  const ids = (id: string) => membersOf(AREAS.find((area) => area.id === id)!, chart).map((x) => x.id);
  const ground = (test: (x: Nuclide) => boolean) => chart.ground.filter(test).map((x) => x.id);
  expect(ids('uranium-series')).toEqual(expect.arrayContaining(['U-238', 'Ra-226', 'Rn-222', 'Pb-206']));
  expect(ids('plutonium-chain')).toContain('Pb-207');
  expect(ids('primordial')).toEqual(expect.arrayContaining(['K-40', 'Bi-209', 'Th-232']));
  expect(new Set(ids('magic'))).toEqual(new Set(['He-4', 'O-16', 'Ca-40', 'Ca-48', 'Ni-48', 'Ni-56', 'Ni-78', 'Sn-100', 'Sn-132', 'Pb-208']));
  // The four stable ones by the data; the fifth is an isomer on the tile of Ta-180.
  expect(ids('odd-odd')).toEqual([...ground(({ stable, z, n }) => stable && z % 2 === 1 && n % 2 === 1), 'Ta-180']);
  // Everything called a doubly magic nucleus has full shells, and nothing outside the last area is without a stable isotope below bismuth.
  const magic = [2, 8, 20, 28, 50, 82, 126];
  for (const id of ids('magic')) expect(magic.includes(chart.get(id)!.z) && magic.includes(chart.get(id)!.n), id).toBe(true);
  const missing = Array.from({ length: 118 }, (_, i) => i + 1).filter((z) => !chart.ground.some((x) => x.z === z && x.stable));
  expect(new Set(ids('no-stable').map((id) => chart.get(id)!.z))).toEqual(new Set(missing));
});
