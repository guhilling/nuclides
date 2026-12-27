import { expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import { arrange, fitting } from './strip.ts';

const chart = new Chart(file as unknown as NuclideFile);

it('puts the main chain in the middle row and nothing twice in one place', () => {
  for (const nuclide of chart.ground.filter((x) => x.year)) {
    const flow = chart.flow(nuclide, 1e-3);
    const places = arrange(chart, flow);
    expect(new Set([...places.values()].map(String)).size, nuclide.id).toBe(places.size);
    for (const x of chart.mainChain(nuclide)) if (places.has(x)) expect(places.get(x)![1]).toBe(0);
    for (const { from, to } of flow.edges) if (to) expect(places.get(to)![0]).toBeGreaterThan(places.get(from)![0]);
  }
});

it('draws a chain smaller only where it does not fit', () => {
  expect(fitting([500, 100], [1000, 300])).toBe(1);
  expect(fitting([2000, 100], [1000, 300])).toBe(0.5);
  expect(fitting([500, 600], [1000, 300])).toBe(0.5);
  expect(fitting([2000, 100], [600, Infinity], 0.6)).toBe(0.6);
});
