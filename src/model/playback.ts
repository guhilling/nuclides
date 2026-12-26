import type { Chart, Flow, FlowEdge } from './chart.ts';
import type { Nuclide } from './nuclide.ts';
import { lifeScale } from './scale.ts';

/** How long the light travels from one nuclide to the next, in milliseconds. */
export const TRAVEL = 450;

/** How long a nuclide holds the light: the longer it lives, the longer; from 0.25 to 1.75 seconds. */
export const dwell = (nuclide: Nuclide): number => 250 + 1500 * lifeScale(nuclide);

export interface Schedule {
  arrivals: Map<Nuclide, number>;
  edges: { edge: FlowEdge; start: number; end: number }[];
  length: number;
}

/** When the light reaches each nuclide and runs along each line, if all branches run at once. */
export function schedule({ nuclides, edges }: Flow): Schedule {
  const arrivals = new Map<Nuclide, number>([[nuclides[0]!, 0]]);
  const timed = [];
  // The edges come in an order in which all that lead to a nuclide are before those leaving it.
  for (const edge of edges) {
    const start = arrivals.get(edge.from)! + dwell(edge.from);
    const end = start + TRAVEL;
    timed.push({ edge, start, end });
    if (edge.to) arrivals.set(edge.to, Math.min(arrivals.get(edge.to) ?? Infinity, end));
  }
  return { arrivals, edges: timed, length: Math.max(0, ...timed.map(({ end }) => end)) };
}

export interface Atom {
  /** Where it is, and from when on. `null` at the end: it broke apart. */
  stops: { nuclide: Nuclide | null; at: number }[];
}

/** Lets each of `count` atoms decay by chance: its way by the shares, its time around the half-life's. */
export function swarm(chart: Chart, start: Nuclide, count: number, random = Math.random): Atom[] {
  return Array.from({ length: count }, () => {
    const stops: Atom['stops'] = [{ nuclide: start, at: 0 }];
    let nuclide = start;
    let at = 0;
    for (;;) {
      const branches = chart.branches(nuclide);
      if (!branches.length || stops.length > 60) return { stops };
      let dice = random();
      const branch = branches.find(({ share }) => (dice -= share) < 0) ?? branches[0]!;
      // Exponential, like the real thing, but nobody waits longer than three times the usual.
      at += dwell(nuclide) * Math.min(3, -Math.log(1 - random())) + TRAVEL;
      stops.push({ nuclide: branch.to, at });
      if (!branch.to) return { stops };
      nuclide = branch.to;
    }
  });
}
