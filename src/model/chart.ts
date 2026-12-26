import { containedIn, stepOf } from './decay.ts';
import { nuclideOf, type Feeding, type NuclideFile } from './load.ts';
import type { Decay, Nuclide } from './nuclide.ts';

/** One way out of a nuclide. */
export interface Branch {
  mode: string;
  /** `null`: it breaks apart (fission), or the daughter is not in the data. */
  to: Nuclide | null;
  /** Of all decays of this nuclide, from 0 to 1. */
  share: number;
  /** Nobody has measured the share; it is assumed because nothing better is known. */
  assumed: boolean;
}

export interface FlowEdge extends Branch {
  from: Nuclide;
  /** Of all decays of the nuclide the flow starts with, from 0 to 1. */
  probability: number;
}

export interface Flow {
  /** In an order in which every nuclide comes after all that decay into it. */
  nuclides: Nuclide[];
  edges: FlowEdge[];
  /** How many of the first nuclide's atoms pass through each, from 0 to 1. */
  reached: Map<Nuclide, number>;
}

const known = (decay: Decay) => decay.share !== null && decay.relation !== '<';

export class Chart {
  readonly all: Nuclide[];
  /** The ground states, one for each tile. */
  readonly ground: Nuclide[];
  readonly #byId: Map<string, Nuclide>;
  readonly #feeding: Feeding;
  readonly #branches = new Map<Nuclide, Branch[]>();

  constructor(file: NuclideFile) {
    this.all = file.nuclides.map(nuclideOf);
    this.ground = this.all.filter((nuclide) => !nuclide.level);
    this.#byId = new Map(this.all.map((nuclide) => [nuclide.id, nuclide]));
    this.#feeding = file.feeding;
  }

  get = (id: string): Nuclide | undefined => this.#byId.get(id);

  readonly #at = new Map<string, Nuclide[]>();
  /** The ground state at this place, followed by its isomers. */
  at(z: number, n: number): Nuclide[] {
    if (!this.#at.size) {
      for (const nuclide of this.all) {
        const key = `${nuclide.z},${nuclide.n}`;
        const place = this.#at.get(key);
        if (place) place.push(nuclide);
        else this.#at.set(key, [nuclide]);
      }
    }
    return this.#at.get(`${z},${n}`) ?? [];
  }

  /** The ways a nuclide decays, the most frequent first. Their shares add up to 1. */
  branches(nuclide: Nuclide): Branch[] {
    let branches = this.#branches.get(nuclide);
    if (!branches) this.#branches.set(nuclide, (branches = this.#findBranches(nuclide)));
    return branches;
  }

  #findBranches(nuclide: Nuclide): Branch[] {
    if (nuclide.stable || !nuclide.decays.length) return [];
    const measured = nuclide.decays.filter(known);
    const assumed = !measured.length;
    // Without any measured share, the evaluators' first guess has to do.
    const decays = assumed ? [{ ...nuclide.decays[0]!, share: 100 }] : measured;
    const modes = new Set(decays.map((decay) => decay.mode));
    const raw: Branch[] = [];
    for (const { mode, share } of decays) {
      const whole = containedIn(mode);
      // Capture and positron emission are the two parts of B+, and lead to the same nuclide.
      if (whole && modes.has(whole) && ['EC', 'e+', 'EC+B+'].includes(mode)) continue;
      const parts = decays
        .filter((other) => containedIn(other.mode) === mode && !['EC', 'e+', 'EC+B+'].includes(other.mode))
        .reduce((sum, other) => sum + other.share!, 0);
      const own = Math.max(0, share! - parts);
      if (own > 0) raw.push(...this.#daughters(nuclide, mode).map(([to, part]) => ({ mode, to, share: own * part, assumed })));
    }
    const sum = raw.reduce((total, branch) => total + branch.share, 0);
    return raw.map((branch) => ({ ...branch, share: branch.share / sum })).sort((a, b) => b.share - a.share);
  }

  #daughters(nuclide: Nuclide, mode: string): [Nuclide | null, number][] {
    const step = stepOf(mode);
    if (!step) return [[null, 1]];
    const [ground, ...isomers] = this.at(nuclide.z + step.dz, nuclide.n + step.dn);
    if (!ground) return [[null, 1]];
    const levels = Object.entries(this.#feeding[nuclide.id]?.[mode] ?? {}).filter(([, share]) => share);
    const found = levels.map(([level, share]): [Nuclide | undefined, number] => [
      level === 'gs' ? ground : isomers.find((isomer) => isomer.level === level),
      share!,
    ]);
    // A level too short-lived to be in the data goes on to the ground state at once.
    const sum = found.reduce((total, [, share]) => total + share, 0);
    return found.length ? found.map(([to, share]) => [to ?? ground, share / sum]) : [[ground, 1]];
  }

  /** The most frequent way down, from the nuclide itself to where it ends. */
  mainChain(nuclide: Nuclide): Nuclide[] {
    const chain = [nuclide];
    for (;;) {
      const next = this.branches(chain.at(-1)!)[0]?.to;
      if (!next || chain.includes(next)) return chain;
      chain.push(next);
    }
  }

  /** Every way down that at least `least` of the atoms take. */
  flow(start: Nuclide, least = 1e-4): Flow {
    const order: Nuclide[] = [];
    const seen = new Set<Nuclide>();
    const visit = (nuclide: Nuclide) => {
      seen.add(nuclide);
      for (const { to } of this.branches(nuclide)) if (to && !seen.has(to)) visit(to);
      order.push(nuclide);
    };
    visit(start);
    order.reverse();
    const place = new Map(order.map((nuclide, index) => [nuclide, index]));
    const reached = new Map([[start, 1]]);
    const edges: FlowEdge[] = [];
    for (const from of order) {
      const amount = reached.get(from);
      if (!amount) continue;
      for (const branch of this.branches(from)) {
        const probability = amount * branch.share;
        // The second test only breaks a circle, which wrong data could make.
        if (probability < least || (branch.to && place.get(branch.to)! <= place.get(from)!)) continue;
        edges.push({ ...branch, from, probability });
        if (branch.to) reached.set(branch.to, (reached.get(branch.to) ?? 0) + probability);
      }
    }
    return { nuclides: order.filter((nuclide) => reached.has(nuclide)), edges, reached };
  }
}
