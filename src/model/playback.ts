import type { Chart, Flow, FlowEdge } from './chart.ts';
import type { Nuclide } from './nuclide.ts';

/** How long the light travels from one nuclide to the next, in milliseconds. */
export const TRAVEL = 450;

const [SHORTEST, LONGEST] = [150, 2400];
/** Half-lives closer together than this many powers of ten do not use the whole range. */
const RANGE = 6;

/** Beyond these, from a nanosecond to a hundred quintillion years, nuclides would press all others together. */
const powerOf = (seconds: number): number => Math.max(-9, Math.min(20, Math.log10(seconds)));

/**
 * How long each nuclide of a chain holds the light, from 0.15 to 2.4 seconds: logarithmic, and between the shortest and
 * the longest half-life of this chain, so that of two branches the one that is quicker in nature clearly is so here.
 */
export function dwellIn(nuclides: readonly Nuclide[]): (nuclide: Nuclide) => number {
  const lives = nuclides.flatMap(({ stable, halfLife }) => (stable || !halfLife ? [] : [powerOf(halfLife.seconds)]));
  const [least, most] = [Math.min(...lives), Math.max(...lives)];
  const range = Math.max(RANGE, most - least);
  return ({ halfLife }) => {
    // Where nothing is known, the nuclide is as a rule very short-lived.
    const place = halfLife ? (powerOf(halfLife.seconds) - (least + most) / 2) / range + 0.5 : 0;
    return SHORTEST + (LONGEST - SHORTEST) * Math.max(0, Math.min(1, place));
  };
}

export interface Schedule {
  dwell(nuclide: Nuclide): number;
  arrivals: Map<Nuclide, number>;
  edges: { edge: FlowEdge; start: number; end: number }[];
  length: number;
}

/** When the light reaches each nuclide and runs along each line, if all branches run at once. */
export function schedule({ nuclides, edges }: Flow): Schedule {
  const reached = new Set(edges.map(({ to }) => to));
  // Usually one, but several ways can also lead to one end.
  const arrivals = new Map<Nuclide, number>(nuclides.filter((x) => !reached.has(x)).map((x) => [x, 0]));
  const dwell = dwellIn(nuclides);
  const timed = [];
  // The edges come in an order in which all that lead to a nuclide are before those leaving it.
  for (const edge of edges) {
    const start = arrivals.get(edge.from)! + dwell(edge.from);
    const end = start + TRAVEL;
    timed.push({ edge, start, end });
    if (edge.to) arrivals.set(edge.to, Math.min(arrivals.get(edge.to) ?? Infinity, end));
  }
  return { dwell, arrivals, edges: timed, length: Math.max(0, ...timed.map(({ end }) => end)) };
}

export interface Atom {
  /** Where it is, and from when on. `null` at the end: it broke apart. */
  stops: { nuclide: Nuclide | null; at: number }[];
}

/** Lets each of `count` atoms decay by chance: its way by the shares, its time around the half-life's. */
export function swarm(chart: Chart, start: Nuclide, count: number, random = Math.random): Atom[] {
  const dwell = dwellIn(chart.flow(start).nuclides);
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
