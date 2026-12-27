import { expect, it } from 'vitest';
import { SYMBOLS } from '../model/elements.ts';
import { ELEMENTS, discoverers } from './elements.ts';
import events from './events.json';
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
