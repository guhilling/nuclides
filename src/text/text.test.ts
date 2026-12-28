import { expect, it } from 'vitest';
import { ELEMENTS } from '../content/elements.ts';
import { TEXTS } from '../content/texts.ts';
import art from '../data/ascii.json';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import { nuclideCard, pictureOf, wrap } from './card.ts';
import { textFiles } from './files.ts';
import { Grid } from './grid.ts';
import { chartGrid, putIsotopes, signFor, TABLE_HEIGHT, tableGrid } from './maps.ts';
import { mainNuclide } from '../model/search.ts';

const chart = new Chart(file as unknown as NuclideFile);
const sign = (x: Parameters<typeof signFor>[0]) => signFor(x, chart);
const mains = ELEMENTS.map((_, z) => mainNuclide(chart, z)!);

it('puts text where it belongs, and leaves no blanks at the end', () => {
  const grid = new Grid();
  grid.put(1, 2, 'ab ');
  expect(grid.toString()).toBe('\n  ab');
  expect(grid.isFree(1, 0)).toBe(true);
  expect(grid.isFree(1, 2)).toBe(false);
});

it('breaks lines between words, and leaves an address whole', () => {
  expect(wrap('one two three', 7)).toEqual(['one two', 'three']);
  expect(wrap('see https://example.org/long', 8, ' ')).toEqual([' see', ' https://example.org/long']);
});

it('has a sign for each kind of decay', () => {
  expect(['Fe-56', 'U-238', 'C-14', 'F-18', 'Fm-258', 'H-5'].map((id) => sign(chart.get(id)!))).toEqual(['#', 'a', '-', '+', 's', 'n']);
  expect(signFor(chart.get('H-7')!, chart, 'life')).toBe('0');
  expect(signFor(chart.get('Fe-56')!, chart, 'binding')).toBe('9');
});

it('draws the periodic table with every element once', () => {
  const words = tableGrid(mains).toString().split(/\s+/).filter(Boolean);
  expect(words.toSorted()).toEqual(ELEMENTS.slice(1).map(({ symbol }) => symbol).toSorted());
});

it('has room for the isotopes of every element', () => {
  for (const { symbol, z } of mains) {
    const grid = tableGrid(mains);
    putIsotopes(grid, symbol, chart.ground.filter((x) => x.z === z), sign);
    expect(grid.rows.length, symbol).toBeLessThanOrEqual(TABLE_HEIGHT);
  }
});

it('draws one character for each nuclide of the chart, protons upwards', () => {
  const grid = chartGrid(chart.ground, sign);
  const cells = grid.rows.flat().filter(({ nuclide }) => nuclide);
  expect(new Set(cells.map(({ nuclide }) => nuclide)).size).toBe(chart.ground.length);
  expect(cells).toHaveLength(chart.ground.length);
  const rowOf = (id: string) => grid.rows.findIndex((line) => line.some(({ nuclide }) => nuclide?.id === id));
  expect(rowOf('U-238')).toBeLessThan(rowOf('Fe-56'));
  expect(grid.toString()).toMatch(/^ +26 Fe [-+#p]+$/m);
});

it('describes a nuclide in both languages', () => {
  const text = nuclideCard(chart.get('Tc-99m')!, chart, TEXTS.de, 'de').join('\n');
  expect(text).toContain('6,0066\u00a0Stunden');
  expect(text).toContain('γ -> Tc-99');
  // The way down, in order.
  expect(text).toMatch(/Tc-99m.*\n {2}\| γ\nTc-99 .*\n {2}\| β⁻\nRu-99 +stabil/);
  expect(nuclideCard(chart.get('Fe-56')!, chart, TEXTS.en, 'en').join('\n')).not.toContain('Decay');
});

it('has a picture in characters wherever an element has one', () => {
  for (const [z, { symbol }] of ELEMENTS.entries()) {
    const picture = pictureOf(z);
    if (picture) expect(art, symbol).toHaveProperty([picture]);
  }
});

it('makes files for the terminal, with who made what', () => {
  const files = textFiles();
  expect([...files.keys()]).toEqual(expect.arrayContaining(['help', 'table', 'chart', 'Tc', 'Tc-99', 'Tc-99m', 'n-1']));
  // Each name is an address and a file, on every system.
  expect([...files.keys()].filter((name) => !/^[A-Za-z]+(-\d+[a-z]?)?$/.test(name))).toEqual([]);
  expect(new Set([...files.keys()].map((name) => name.toLowerCase())).size).toBe(files.size);
  expect(files.get('Tc-99')).toContain('NUBASE2020, CC BY 3.0');
  expect(files.get('Fe')).toContain('CC BY-SA 4.0');
  expect(files.get('Fe')).toContain('commons.wikimedia.org');
});
