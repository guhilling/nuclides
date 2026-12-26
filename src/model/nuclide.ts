/** How exactly a value is known. `?`: expected, but never measured. */
export type Relation = '=' | '~' | '<' | '>' | '?';

export interface Decay {
  /** As NUBASE writes it, such as `B-n`. */
  mode: string;
  /** In percent; `null` where nobody has measured it. */
  share: number | null;
  relation: Relation;
  /** From systematics (NUBASE's `#`), not from a measurement. */
  estimated: boolean;
}

export interface HalfLife {
  seconds: number;
  /** The number and unit as published, such as `4.463` and `Gy`. */
  value: string;
  unit: string;
  relation: Relation;
  estimated: boolean;
}

export type Level = '' | 'm' | 'n';

export interface Nuclide {
  id: string;
  z: number;
  n: number;
  a: number;
  symbol: string;
  /** `m` and `n` are long-lived excited states (isomers) of the ground state. */
  level: Level;
  stable: boolean;
  halfLife: HalfLife | null;
  spin: string;
  /** Share of the element's atoms found on Earth, in percent. */
  abundance: number | null;
  /** The year of discovery. `null`: never observed, its properties are predicted. */
  year: number | null;
  /** In keV. */
  massExcess: number | null;
  decays: Decay[];
}

export const idOf = (symbol: string, a: number, level: Level = ''): string => `${symbol}-${a}${level}`;
