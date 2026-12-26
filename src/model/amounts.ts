import type { Chart } from './chart.ts';
import type { Nuclide } from './nuclide.ts';

export interface Amounts {
  /** In seconds, growing by the same factor from step to step. */
  times: number[];
  /** Of all atoms there were at the start, from 0 to 1, for each time. */
  series: Map<Nuclide, number[]>;
  /** Decays per second and atom at the start, all nuclides together. */
  activity: number[];
}

/** Half-lives nobody has measured count as this short: gone before anything else happens. */
const AT_ONCE = 1e-9;

const rateOf = (nuclide: Nuclide) =>
  nuclide.stable ? 0 : Math.LN2 / Math.max(AT_ONCE, nuclide.halfLife?.seconds ?? AT_ONCE);

/**
 * How much there is of each nuclide of a decay chain over time, starting with the first alone.
 *
 * Solves the decay equations nuclide by nuclide in the order of the chain. What flows in is taken as
 * changing evenly within a step, and is then integrated exactly; so half-lives of microseconds and of
 * billions of years do not disturb each other. Each step makes the time 2 % longer.
 */
export function amounts(chart: Chart, start: Nuclide): Amounts {
  const { nuclides, edges } = chart.flow(start, 1e-7);
  const lives = nuclides.map((x) => (x.stable ? 0 : (x.halfLife?.seconds ?? 0))).filter((s) => s > AT_ONCE);
  const first = Math.max(AT_ONCE, start.halfLife?.seconds ?? AT_ONCE);
  const end = Math.max(first, ...lives) * 20;
  // Early enough that even the first daughters are still building up.
  const begin = Math.min(first, ...lives) * 1e-3;
  const steps = Math.ceil(Math.log(end / begin) / Math.log(1.02));
  const times = Array.from({ length: steps + 1 }, (_, i) => begin * (end / begin) ** (i / steps));
  const incoming = new Map<Nuclide, { from: Nuclide; share: number }[]>();
  for (const { from, to, share } of edges) {
    if (to) incoming.set(to, [...(incoming.get(to) ?? []), { from, share }]);
  }
  const series = new Map<Nuclide, number[]>();
  for (const nuclide of nuclides) {
    const rate = rateOf(nuclide);
    const values: number[] = [];
    const sources = incoming.get(nuclide) ?? [];
    const inflow = (i: number) => {
      let sum = 0;
      for (const { from, share } of sources) sum += rateOf(from) * share * (i < 0 ? (from === start ? 1 : 0) : series.get(from)![i]!);
      return sum;
    };
    let amount = nuclide === start ? 1 : 0;
    let before = inflow(-1);
    for (let i = 0; i < times.length; i++) {
      const dt = times[i]! - (times[i - 1] ?? 0);
      const after = inflow(i);
      const x = rate * dt;
      const kept = Math.exp(-x);
      // The weights of what flows in at the end and at the beginning of the step.
      const [late, early] =
        x < 1e-4 ? [0.5 - x / 6, 0.5 - x / 3] : [1 / x - (1 - kept) / (x * x), (1 - kept) / (x * x) - kept / x];
      amount = amount * kept + dt * (after * late + before * early);
      values.push(amount);
      before = after;
    }
    series.set(nuclide, values);
  }
  const activity = times.map((_, i) => nuclides.reduce((sum, nuclide) => sum + rateOf(nuclide) * series.get(nuclide)![i]!, 0));
  return { times, series, activity };
}
