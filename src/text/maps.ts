import type { Chart } from '../model/chart.ts';
import { familyOf, type Family } from '../model/decay.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { MAGIC } from '../view/chart-scene.ts';
import { levelOf } from '../view/colours.ts';
import { placeOf } from '../view/table-scene.ts';
import type { Settings } from '../settings.ts';
import { Grid } from './grid.ts';

/** One character for each kind of decay; "#" is stable, "?" unknown. */
export const SIGNS: Record<Family, string> = {
  alpha: 'a', 'beta-minus': '-', 'beta-plus': '+', fission: 's', proton: 'p', neutron: 'n', cluster: 'c', isomeric: 'i',
};

/** What a nuclide is in the chart: how it decays, or from 0 to 9 what the colours show instead. */
export function signFor(nuclide: Nuclide, chart: Chart, by: Settings['colour'] = 'decay'): string {
  if (nuclide.stable && by !== 'binding' && by !== 'year') return '#';
  if (by !== 'decay') {
    const level = levelOf(nuclide, by);
    return level === null ? '?' : String(Math.min(9, Math.max(0, Math.floor(level * 10))));
  }
  const mode = chart.branches(nuclide)[0]?.mode;
  return mode ? SIGNS[familyOf(mode)] : '?';
}

export type Sign = (nuclide: Nuclide) => string;

/** From one element to the next, and from one period to the next. */
const [ACROSS, DOWN] = [3, 2];
const WIDE = 18 * ACROSS - 1;
/** The rows of the periodic table, with the lanthanides and actinides below. */
const TABLE_ROWS = 10;

/** The periodic table, two characters for each element. `mains` has the nuclide that stands for each. */
export function tableGrid(mains: readonly Nuclide[], hasNeutron = false): Grid {
  const grid = new Grid();
  for (const nuclide of mains) {
    if (!nuclide.z && !hasNeutron) continue;
    const [column, row] = placeOf(nuclide.z);
    grid.put(Math.ceil(row) * DOWN, column * ACROSS, nuclide.symbol.padEnd(2), { nuclide, isElement: true });
  }
  return grid;
}

/** The isotopes of an element below the table: the mass and a sign for each. */
export function putIsotopes(grid: Grid, title: string, isotopes: readonly Nuclide[], sign: Sign): void {
  const top = TABLE_ROWS * DOWN;
  grid.put(top, 0, title);
  const size = 5;
  const perRow = Math.floor((WIDE + 1) / size);
  isotopes.forEach((x, i) => grid.put(top + 1 + Math.floor(i / perRow), (i % perRow) * size, `${x.a}${sign(x)}`, { nuclide: x }));
}

/** Rows that the isotopes need at most, so that nothing moves when they appear. */
export const TABLE_HEIGHT = TABLE_ROWS * DOWN + 1 + 5;

/** Room for "118 Og " on the left of each row. */
const NAME = 7;

/** The chart: neutrons to the right, protons upwards, one character for each nuclide. */
export function chartGrid(nuclides: readonly Nuclide[], sign: Sign, hasMagic = true): Grid {
  const grid = new Grid();
  const top = Math.max(...nuclides.map(({ z }) => z));
  const ends = new Map<number, [first: number, last: number]>();
  const columns = new Map<number, [low: number, high: number]>();
  for (const { z, n } of nuclides) {
    const row = ends.get(z);
    ends.set(z, row ? [Math.min(row[0], n), Math.max(row[1], n)] : [n, n]);
    const column = columns.get(n);
    columns.set(n, column ? [Math.min(column[0], z), Math.max(column[1], z)] : [z, z]);
  }
  for (const nuclide of nuclides) grid.put(top - nuclide.z, NAME + nuclide.n, sign(nuclide), { nuclide });
  // The scale is at the foot; the magic numbers of neutrons are written where their lines end.
  const foot = top + 1;
  for (let n = 0; n <= Math.max(...columns.keys()); n += 10) grid.put(foot, NAME + n, String(n));
  for (const count of hasMagic ? MAGIC : []) {
    const column = columns.get(count);
    if (column) {
      for (const z of [column[1] + 1, column[1] + 2, column[0] - 1, column[0] - 2]) {
        if (z >= 0 && z <= top && grid.isFree(top - z, NAME + count)) grid.put(top - z, NAME + count, ':');
      }
      const under = top - column[0] + 3;
      if (column[0] > 3 && under < foot) grid.put(under, NAME + count, String(count));
    }
    const row = ends.get(count);
    if (row) grid.put(top - count, NAME + row[1] + 1, `.. ${count}`);
  }
  // Last, so that no line runs through a name.
  for (const [z, [first]] of ends) {
    const { symbol } = nuclides.find((x) => x.z === z)!;
    const name = `${z} ${symbol} `;
    grid.put(top - z, NAME + first - name.length, name);
  }
  return grid;
}
