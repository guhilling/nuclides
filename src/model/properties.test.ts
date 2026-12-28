import { expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { Chart } from './chart.ts';
import type { NuclideFile } from './load.ts';
import { Properties, STABLE, ticks } from './properties.ts';

const chart = new Chart(file as unknown as NuclideFile);
const properties = new Properties(chart);
const of = (property: Parameters<Properties['value']>[0], id: string) => properties.value(property, chart.get(id)!);

it('works out energies from the masses as published (AME2020)', () => {
  expect(of('qa', 'U-238')).toBeCloseTo(4.27, 2);
  expect(of('qb', 'C-14')).toBeCloseTo(0.156, 3);
  expect(of('sn', 'O-16')).toBeCloseTo(15.664, 2);
  expect(of('sp', 'O-16')).toBeCloseTo(12.127, 2);
  expect(of('s2n', 'O-16')).toBeCloseTo(28.89, 1);
});

it('has nickel-62 as the most tightly bound nucleus', () => {
  const best = chart.ground.filter((x) => x.year !== null).sort((a, b) => (properties.value('binding', b) ?? 0) - (properties.value('binding', a) ?? 0))[0]!;
  expect(best.id).toBe('Ni-62');
});

it('drops behind a magic number, and keeps stable nuclides above all half-lives', () => {
  expect(of('s2n', 'Pb-210')! - of('s2n', 'Pb-208')!).toBeLessThan(-4);
  for (const x of chart.ground) if (!x.stable) expect(properties.value('life', x) ?? 0).toBeLessThan(STABLE - 1);
  expect(of('life', 'Pb-208')).toBe(STABLE);
  expect(of('sn', 'H-1')).toBeNull();
});

it('finds round numbers for an axis', () => {
  expect(ticks(0, 9, 5)).toEqual([0, 2, 4, 6, 8]);
  expect(ticks(-0.31, 0.31, 6)).toEqual([-0.2, 0, 0.2]);
  expect(ticks(50.2, 53.1, 10, true)).toEqual([51, 52, 53]);
});
