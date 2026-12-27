import type { Nuclide } from './nuclide.ts';
import { YEAR } from './units.ts';

/** The timeline's first place stands for everything known before 1650. */
export const FIRST_YEAR = 1649;
export const LAST_YEAR = 2020;

export type Order = 'elements' | 'nuclides';

/** The timeline's first year: single nuclides were only told apart after radioactivity was found. */
export const firstYear = (order: Order): number => (order === 'elements' ? FIRST_YEAR : 1895);

/** Around since the Earth was formed, so whoever found the element had it in hand. */
const isPrimordial = ({ stable, abundance, halfLife }: Nuclide) =>
  stable || (abundance !== null && halfLife !== null && halfLife.seconds > 1e8 * YEAR);

export class History {
  readonly #years: Map<Nuclide, number>;
  /** The elements that come up in a year with their stable nuclides, by number of protons. */
  readonly stops = new Map<number, number[]>();

  /**
   * @param elementYears When each element was discovered, by protons; `null` before 1650.
   * @param order Whether stable and primordial nuclides come up with their element or in the year they were told apart.
   */
  constructor(ground: Nuclide[], elementYears: (number | null)[], order: Order) {
    this.#years = new Map(
      ground.flatMap((x): [Nuclide, number][] => {
        const year = order === 'elements' && isPrimordial(x) ? (elementYears[x.z] ?? FIRST_YEAR) : x.year;
        return year === null ? [] : [[x, year]];
      }),
    );
    const firsts = new Map<number, number>();
    for (const x of ground) {
      const year = this.#years.get(x);
      if (x.stable && year !== undefined) firsts.set(x.z, Math.min(year, firsts.get(x.z) ?? Infinity));
    }
    for (const [z, year] of firsts) this.stops.set(year, [...(this.stops.get(year) ?? []), z]);
  }

  isKnown = (nuclide: Nuclide, year: number): boolean => (this.#years.get(nuclide) ?? Infinity) <= year;

  count(year: number): { elements: number; nuclides: number } {
    const known = [...this.#years].filter(([, since]) => since <= year).map(([x]) => x);
    return { nuclides: known.length, elements: new Set(known.map(({ z }) => z).filter((z) => z)).size };
  }
}
