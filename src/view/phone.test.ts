import { expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import { besides, isotopesOf, swipeOf } from './phone.ts';

const chart = new Chart(file as unknown as NuclideFile);
const get = (id: string) => chart.get(id)!;

it('finds the isotopes beside one, isomers included', () => {
  expect(besides(get('U-238'), 1, chart)?.id).toBe('U-239');
  expect(besides(get('U-238'), -1, chart)?.id).toBe('U-237');
  expect(besides(get('Tc-99m'), 1, chart)?.id).toBe('Tc-100');
});

it('ends at the first and the last isotope', () => {
  const all = isotopesOf(get('U-238'), chart);
  expect(besides(all[0]!, -1, chart)).toBeUndefined();
  expect(besides(all.at(-1)!, 1, chart)).toBeUndefined();
});

it('lists a predicted isotope only while it is chosen', () => {
  const predicted = chart.ground.find(({ z, year }) => z === 92 && year === null)!;
  expect(isotopesOf(get('U-238'), chart)).not.toContain(predicted);
  expect(isotopesOf(predicted, chart)).toContain(predicted);
});

it.each([
  ['to the left', { x: 300, y: 400 }, { x: 200, y: 410 }, 200, 1],
  ['to the right', { x: 100, y: 400 }, { x: 200, y: 390 }, 200, -1],
  ['too short', { x: 200, y: 400 }, { x: 160, y: 400 }, 200, 0],
  ['scrolling', { x: 200, y: 400 }, { x: 130, y: 300 }, 200, 0],
  ['slow, as when selecting text', { x: 300, y: 400 }, { x: 200, y: 400 }, 900, 0],
  ["from the edge, the browser's own", { x: 10, y: 400 }, { x: 200, y: 400 }, 200, 0],
] as const)('reads a swipe: %s', (_, from, to, time, expected) => {
  expect(swipeOf({ ...from, time: 0 }, { ...to, time }, 390)).toBe(expected);
});
