import { expect, it } from 'vitest';
import { SYMBOLS } from '../model/elements.ts';
import { ELEMENTS, discoverers } from './elements.ts';
import events from './events.json';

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
