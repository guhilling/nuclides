import type { Nuclide } from './nuclide.ts';
import { YEAR } from './units.ts';

/**
 * The half-life on a scale from 0 to 1, logarithmic from a nanosecond to a hundred quintillion years.
 * Stable nuclides are 1; where nothing is known it is 0, like the shortest-lived.
 */
export function lifeScale({ stable, halfLife }: Nuclide): number {
  if (stable) return 1;
  if (!halfLife) return 0;
  return Math.max(0.02, Math.min(0.92, (Math.log10(halfLife.seconds) + 9) / 29));
}

/**
 * Radioactive, and yet around since the Earth was formed. Others found in nature, such as thorium-230, are
 * only there because these keep making them.
 */
export const isPrimordial = ({ stable, abundance, halfLife }: Nuclide): boolean =>
  !stable && abundance !== null && halfLife !== null && halfLife.seconds > 1e8 * YEAR;

/** Binding energy per nucleon in MeV; `null` where the mass is not known. */
export function bindingEnergy({ z, n, a, massExcess }: Nuclide): number | null {
  // Mass excess of a hydrogen atom and of a neutron in keV (AME2020).
  return massExcess === null ? null : (z * 7288.971 + n * 8071.318 - massExcess) / a / 1000;
}

/** What a half-life can be compared with, each up to its limit in seconds. The names are keys of the texts. */
const COMPARISONS = [
  [1e-3, 'blink'],
  [1, 'heartbeat'],
  [600, 'break'],
  [86_400, 'day'],
  [YEAR, 'year'],
  [80 * YEAR, 'lifetime'],
  [12_000 * YEAR, 'farming'],
  [300_000 * YEAR, 'mankind'],
  [66e6 * YEAR, 'dinosaurs'],
  [4.54e9 * YEAR, 'earth'],
  [13.8e9 * YEAR, 'universe'],
  [Infinity, 'beyond'],
] as const;

export type Comparison = (typeof COMPARISONS)[number][1];

/** `null` where there is nothing to say: "more than 9 years" may still be longer than a lifetime. */
export function compare({ halfLife }: Nuclide): Comparison | null {
  if (!halfLife) return null;
  const found = COMPARISONS.find(([limit]) => halfLife.seconds < limit)![1];
  return halfLife.relation === '>' && found !== 'beyond' ? null : found;
}
