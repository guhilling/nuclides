import type { Chart } from './chart.ts';
import type { Nuclide } from './nuclide.ts';
import { bindingEnergy } from './scale.ts';

/** What the plot can show of a nuclide. Energies are in MeV. */
export const PROPERTIES = ['a', 'n', 'z', 'binding', 'life', 'sn', 'sp', 's2n', 'qa', 'qb', 'year', 'abundance'] as const;
export type Property = (typeof PROPERTIES)[number];

/** These can be compared with each other, so they share a scale. */
export const ENERGIES: readonly Property[] = ['sn', 'sp', 's2n', 'qa', 'qb'];
/** Counted, not measured: there is nothing between two of them. */
export const WHOLE: readonly Property[] = ['a', 'n', 'z', 'year'];

/** Where stable nuclides stand on the scale of half-lives, the logarithm of seconds: above the longest one known, 10^32. */
export const STABLE = 35;

// Mass excess in keV (AME2020).
const HYDROGEN = 7288.971;
const NEUTRON = 8071.318;
const HELIUM = 2424.916;

/** Everything about nuclides that can be put on an axis; `null` where it is not known. */
export class Properties {
  #chart: Chart;
  #values = new Map<Property, Map<Nuclide, number | null>>();

  constructor(chart: Chart) {
    this.#chart = chart;
  }

  value(property: Property, nuclide: Nuclide): number | null {
    let values = this.#values.get(property);
    if (!values) this.#values.set(property, (values = new Map()));
    let value = values.get(nuclide);
    if (value === undefined) values.set(nuclide, (value = this.#work(property, nuclide)));
    return value;
  }

  #work(property: Property, nuclide: Nuclide): number | null {
    const { z, n, massExcess, stable, halfLife } = nuclide;
    /** What sets free the difference between this nucleus and another one with what is left over. */
    const freed = (dz: number, dn: number, rest: number): number | null => {
      const other = this.#chart.at(z + dz, n + dn)[0]?.massExcess ?? null;
      return massExcess === null || other === null ? null : (massExcess - other - rest) / 1000;
    };
    const cost = (value: number | null) => (value === null ? null : -value);
    switch (property) {
      case 'a': case 'n': case 'z': return nuclide[property];
      case 'binding': return bindingEnergy(nuclide);
      case 'life': return stable ? STABLE : halfLife ? Math.log10(halfLife.seconds) : null;
      case 'sn': return cost(freed(0, -1, NEUTRON));
      case 'sp': return cost(freed(-1, 0, HYDROGEN));
      case 's2n': return cost(freed(0, -2, 2 * NEUTRON));
      case 'qa': return freed(-2, -2, HELIUM);
      case 'qb': return freed(1, -1, 0);
      case 'year': case 'abundance': return nuclide[property];
    }
  }
}

/** Round numbers from one value to another, at most `most` of them. */
export function ticks(from: number, to: number, most: number, isWhole = false): number[] {
  const rough = (to - from) / Math.max(1, most);
  const power = 10 ** Math.floor(Math.log10(rough));
  let step = [1, 2, 5, 10].map((x) => x * power).find((x) => x >= rough * 0.999)!;
  if (isWhole) step = Math.max(1, step);
  const first = Math.ceil(from / step - 1e-9);
  // Counted in steps, so that nothing adds up to 0.30000000000000004.
  return Array.from({ length: Math.floor(to / step + 1e-9) - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}
