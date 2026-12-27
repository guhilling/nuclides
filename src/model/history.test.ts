import { expect, it } from 'vitest';
import { ELEMENTS } from '../content/elements.ts';
import file from '../data/nuclides.json';
import { Chart } from './chart.ts';
import { FIRST_YEAR, History, LAST_YEAR } from './history.ts';
import type { NuclideFile } from './load.ts';

const chart = new Chart(file as unknown as NuclideFile);
const get = (id: string) => chart.get(id)!;
const years = ELEMENTS.map(({ year }) => year);
const elements = new History(chart.ground, years, 'elements');
const nuclides = new History(chart.ground, years, 'nuclides');

it('brings stable nuclides up with their element, radioactive ones in their own year', () => {
  expect(elements.isKnown(get('H-1'), 1765)).toBe(false);
  expect(elements.isKnown(get('H-1'), 1766)).toBe(true);
  expect(elements.isKnown(get('Fe-56'), FIRST_YEAR)).toBe(true);
  expect(elements.isKnown(get('Tc-99'), 1937)).toBe(false);
  expect(nuclides.isKnown(get('Fe-56'), 1900)).toBe(false);
  // In hand since their elements were found, though not stable.
  expect(elements.isKnown(get('U-238'), 1789)).toBe(true);
  expect(elements.isKnown(get('Th-232'), 1829)).toBe(true);
  expect(elements.isKnown(get('Bi-209'), FIRST_YEAR)).toBe(true);
  expect(elements.isKnown(get('U-234'), 1900)).toBe(false);
});

it('stops once for each element with stable nuclides', () => {
  for (const history of [elements, nuclides]) {
    const stops = [...history.stops.values()].flat();
    expect(stops.length).toBe(new Set(stops).size);
    expect(stops.length).toBe(80);
    expect(stops).not.toContain(43);
  }
  expect(elements.stops.get(1898)).toEqual([10, 36, 54]);
});

it('counts what is known', () => {
  expect(elements.count(LAST_YEAR)).toEqual({ elements: 118, nuclides: 3340 });
  expect(nuclides.count(1895)).toEqual({ elements: 0, nuclides: 0 });
});
