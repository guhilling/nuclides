import { SYMBOLS } from './elements.ts';
import { idOf, type Level, type Nuclide, type Relation } from './nuclide.ts';
import { SECONDS } from './units.ts';

export type Row = [
  z: number,
  a: number,
  level: Level,
  /** 0 decays, 1 is stable, 2 is unbound. */
  state: 0 | 1 | 2,
  halfLife: [value: string, unit: string, relation: Relation, estimated: 0 | 1] | null,
  spin: string,
  abundance: number | null,
  year: number | null,
  massExcess: number | null,
  decays: [mode: string, share: number | null, relation: Relation, estimated: 0 | 1][],
];

/** For a decay whose daughter level is known: the shares of the levels, in percent. */
export type Feeding = Record<string, Record<string, Partial<Record<'gs' | Level, number>>>>;

export interface NuclideFile {
  nuclides: Row[];
  feeding: Feeding;
}

export const nuclideOf = ([z, a, level, state, life, spin, abundance, year, massExcess, decays]: Row): Nuclide => ({
  id: idOf(SYMBOLS[z]!, a, level),
  z,
  n: a - z,
  a,
  symbol: SYMBOLS[z]!,
  level,
  stable: state === 1,
  unbound: state === 2,
  halfLife: life && {
    seconds: Number(life[0]) * SECONDS[life[1]]!,
    value: life[0],
    unit: life[1],
    relation: life[2],
    estimated: life[3] === 1,
  },
  spin,
  abundance,
  year,
  massExcess,
  decays: decays.map(([mode, share, relation, estimated]) => ({ mode, share, relation, estimated: estimated === 1 })),
});
