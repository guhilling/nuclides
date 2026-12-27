import { describe, expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { amounts, type Amounts } from './amounts.ts';
import { Chart } from './chart.ts';
import type { NuclideFile } from './load.ts';
import { schedule, swarm, TRAVEL } from './playback.ts';
import { bindingEnergy, compare, lifeScale } from './scale.ts';
import { find } from './search.ts';

const chart = new Chart(file as unknown as NuclideFile);
const get = (id: string) => chart.get(id)!;

describe('search', () => {
  const names = [['Neutron', 'Wasserstoff'], ['neutron', 'hydrogen']];
  names[0]![86] = 'Radon'; names[0]![92] = 'Uran'; names[1]![92] = 'uranium'; names[0]![82] = 'Blei';
  names[0]!.length = names[1]!.length = 119;
  const full = names.map((list) => Array.from(list, (name) => name ?? '?'));
  it.each([
    ['U-238', 'U-238'], ['238U', 'U-238'], ['u 238', 'U-238'], ['Uran-235', 'U-235'], ['uranium 235', 'U-235'], ['Tc-99m', 'Tc-99m'],
    ['99mTc', 'Tc-99m'], ['Radon', 'Rn-222'], ['blei', 'Pb-208'], ['92', 'U-238'], ['urani', 'U-238'], ['H', 'H-1'], ['Wasserstoff-3', 'H-3'],
    ['N', 'N-14'], ['N-14', 'N-14'], ['14N', 'N-14'], ['n-1', 'n-1'], ['1n', 'n-1'], ['Neutron', 'n-1'],
  ])('%s', (query, id) => expect(find(chart, query, full)?.id).toBe(id));
  it.each(['', 'xyz', 'U-999', '999'])('finds nothing for "%s"', (query) => expect(find(chart, query, full)).toBeUndefined());
});

describe('scales', () => {
  it('orders half-lives', () => {
    expect(lifeScale(get('Po-214'))).toBeLessThan(lifeScale(get('Rn-222')));
    expect(lifeScale(get('Rn-222'))).toBeLessThan(lifeScale(get('U-238')));
    expect(lifeScale(get('Pb-206'))).toBe(1);
  });
  it('knows where nuclei are bound most tightly', () => {
    const best = chart.ground.filter((x) => x.year).sort((a, b) => bindingEnergy(b)! - bindingEnergy(a)!);
    expect(best.slice(0, 3).map(({ id }) => id)).toEqual(['Ni-62', 'Fe-58', 'Fe-56']);
    expect(bindingEnergy(best[0]!)).toBeCloseTo(8.795, 3);
  });
  it('compares', () => {
    expect(compare(get('Th-232'))).toBe('beyond');
    expect(compare(get('Pb-206'))).toBeNull();
    // Only known to be more than nine years.
    expect(compare(get('Bk-248'))).toBeNull();
  });
});

describe('playback', () => {
  it('runs branches at the same time and joins them again', () => {
    const { arrivals, dwell, edges, length } = schedule(chart.flow(get('Bi-212'), 1e-3));
    expect(arrivals.get(get('Po-212'))).toBe(dwell(get('Bi-212')) + TRAVEL);
    expect(arrivals.get(get('Tl-208'))).toBe(arrivals.get(get('Po-212')));
    expect(length).toBe(Math.max(...edges.map(({ end }) => end)));
  });
  it('lets the quicker of two branches be quicker', () => {
    // Bismuth-212 to lead-208: by polonium-212 (0.3 µs) or thallium-208 (3 minutes).
    const { dwell } = schedule(chart.flow(get('Bi-212'), 1e-3));
    expect(dwell(get('Tl-208'))).toBeGreaterThan(5 * dwell(get('Po-212')));
    expect(dwell(get('Bi-212'))).toBeGreaterThan(dwell(get('Tl-208')));
    // 66 and 6 hours are close, on the scale of a chain that goes on to 211,100 years.
    const near = schedule(chart.flow(get('Mo-99'), 1e-3)).dwell;
    expect(near(get('Mo-99')) - near(get('Tc-99m'))).toBeLessThan(400);
  });
  it('is not thrown off by the shortest half-lives', () => {
    // Boron-9 falls apart by lithium-5 or beryllium-8 within less than a femtosecond.
    for (const id of ['C-9', 'B-9', 'Be-8', 'H-7']) expect(schedule(chart.flow(get(id))).edges.every(({ end }) => end > 0 && end < 30_000)).toBe(true);
  });
  it('runs several ways to one end', () => {
    const { arrivals, edges, length } = schedule(chart.waysTo(get('Kr-80')));
    expect(arrivals.get(get('Zr-80'))).toBe(0);
    expect(arrivals.get(get('Br-80m'))).toBe(0);
    expect(edges.every(({ start, end }) => start > 0 && end > start)).toBe(true);
    expect(length).toBeLessThan(30_000);
  });
  it('has nothing to play for a stable nuclide', () => expect(schedule(chart.flow(get('Pb-206'))).length).toBe(0));
  it('sends atoms by the shares', () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const atoms = swarm(chart, get('Bi-212'), 4000, random);
    const viaPolonium = atoms.filter(({ stops }) => stops[1]!.nuclide === get('Po-212')).length;
    expect(viaPolonium / 4000).toBeCloseTo(0.64, 1);
    expect(atoms.every(({ stops }) => stops.at(-1)!.nuclide === get('Pb-208'))).toBe(true);
  });
});

describe('amounts', () => {
  const at = (result: Amounts, id: string, seconds: number) => {
    const i = result.times.findIndex((time) => time >= seconds);
    return result.series.get(get(id))![i]!;
  };
  it('halves in a half-life', () => {
    const result = amounts(chart, get('Tc-99m'))!;
    expect(at(result, 'Tc-99m', get('Tc-99m').halfLife!.seconds)).toBeCloseTo(0.5, 1);
  });
  it('takes the shortest half-lives as they are, and none where none is known', () => {
    expect(at(amounts(chart, get('Be-8'))!, 'Be-8', get('Be-8').halfLife!.seconds)).toBeCloseTo(0.5, 1);
    expect(amounts(chart, chart.all.find((x) => !x.stable && !x.halfLife)!)).toBeNull();
  });
  it.each(['Be-8', 'U-238', 'Th-232', 'Rn-222', 'Mo-99', 'U-235'])('loses no atoms: %s', (id) => {
    const { times, series } = amounts(chart, get(id))!;
    for (let i = 0; i < times.length; i += 50) {
      const sum = [...series.values()].reduce((total, values) => total + values[i]!, 0);
      expect(sum).toBeGreaterThan(0.999);
      expect(sum).toBeLessThan(1.001);
    }
  });
  it('reaches secular equilibrium: radium in old uranium', () => {
    // As much radium per uranium as their half-lives are to each other.
    const result = amounts(chart, get('U-238'))!;
    const time = 1e8 * 31556926;
    const expected = get('Ra-226').halfLife!.seconds / get('U-238').halfLife!.seconds;
    expect(at(result, 'Ra-226', time) / at(result, 'U-238', time) / expected).toBeCloseTo(1, 1);
  });
  it('matches the exact solution of two steps (Bateman)', () => {
    const result = amounts(chart, get('Sr-90'))!;
    const [a, b] = ['Sr-90', 'Y-90'].map((id) => Math.LN2 / get(id).halfLife!.seconds) as [number, number];
    for (const t of [1e4, 1e5, 1e6, 1e8]) {
      const i = result.times.findIndex((time) => time >= t);
      const time = result.times[i]!;
      const exact = (a / (b - a)) * (Math.exp(-a * time) - Math.exp(-b * time));
      expect(result.series.get(get('Y-90'))![i]! / exact).toBeCloseTo(1, 2);
    }
  });
});
