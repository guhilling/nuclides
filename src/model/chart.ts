import { containedIn, stepOf } from './decay.ts';
import { nuclideOf, type Feeding, type NuclideFile } from './load.ts';
import type { Decay, Nuclide } from './nuclide.ts';
import { isPrimordial } from './scale.ts';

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

/** A branch, with the nuclide it leaves. */
export interface Origin extends Branch {
  from: Nuclide;
}

export interface FlowEdge extends Origin {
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

const isMeasured = (decay: Decay) => decay.share !== null && decay.share > 0 && decay.relation !== '<';

const PARTS_OF_BETA_PLUS = new Set(['EC', 'e+', 'EC+B+']);

/** Shares, in percent, that are missing from 100 only because the others are rounded or limits. */
const ROUNDING = 3;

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
    if (nuclide.stable) return [];
    const measured = nuclide.decays.filter(isMeasured);
    const modes = new Set(measured.map((decay) => decay.mode));
    const own: { mode: string; share: number; assumed: boolean }[] = [];
    for (const { mode, share } of measured) {
      // Capture and positron emission are the two parts of B+, and lead to the same nuclide.
      if (PARTS_OF_BETA_PLUS.has(mode) && modes.has('B+')) continue;
      const parts = measured
        .filter((other) => containedIn(other.mode) === mode && !PARTS_OF_BETA_PLUS.has(other.mode))
        .reduce((sum, other) => sum + other.share!, 0);
      if (share! > parts) own.push({ mode, share: share! - parts, assumed: false });
    }
    const rest = 100 - own.reduce((sum, { share }) => sum + share, 0);
    if (rest > ROUNDING) {
      // Nobody has measured where the rest goes. The evaluators list the likeliest mode first.
      const open = nuclide.decays.filter((decay) => !modes.has(decay.mode) && decay.share !== 0);
      const likely = open.filter((decay) => decay.share === null && this.#allowed(nuclide, decay.mode));
      const guess = likely[0] ?? open.find((decay) => decay.share !== null) ?? open[0];
      if (guess) own.push({ mode: guess.mode, share: rest, assumed: true });
    }
    const sum = own.reduce((total, { share }) => total + share, 0);
    return own
      .flatMap(({ mode, share, assumed }) =>
        this.#daughters(nuclide, mode).map(([to, part]) => ({ mode, to, share: (share * part) / sum, assumed })),
      )
      .sort((a, b) => b.share - a.share);
  }

  /** Whether a beta or isomeric decay goes downhill in energy; other modes are taken as listed. */
  #allowed(nuclide: Nuclide, mode: string): boolean {
    if (!['B-', 'B+', 'EC', 'IT'].includes(mode)) return true;
    const daughter = this.#daughters(nuclide, mode)[0]?.[0];
    if (!daughter || daughter.massExcess === null || nuclide.massExcess === null) return true;
    return daughter.massExcess < nuclide.massExcess;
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

  #parents: Map<Nuclide, Origin[]> | undefined;
  /** What decays straight into a nuclide, the most certain way first. */
  parents(nuclide: Nuclide): Origin[] {
    if (!this.#parents) {
      this.#parents = new Map();
      for (const from of this.all) {
        for (const branch of this.branches(from)) {
          if (branch.to) this.#parents.set(branch.to, [...(this.#parents.get(branch.to) ?? []), { ...branch, from }]);
        }
      }
      for (const list of this.#parents.values()) list.sort((a, b) => b.share - a.share);
    }
    return this.#parents.get(nuclide) ?? [];
  }

  /** All nuclides whose most frequent way down leads through this one, and itself. */
  basin(nuclide: Nuclide): Set<Nuclide> {
    const found = new Set([nuclide]);
    for (const item of found) {
      for (const { from } of this.parents(item)) if (this.branches(from)[0]!.to === item) found.add(from);
    }
    return found;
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

  #natural: Set<Nuclide> | undefined;
  /** What comes from the radioactive nuclides that are as old as the Earth. */
  #isNatural(nuclide: Nuclide): boolean {
    this.#natural ??= new Set(this.all.filter((x) => !x.stable && isPrimordial(x)).flatMap((x) => this.flow(x, 0.01).nuclides));
    return this.#natural.has(nuclide);
  }

  /**
   * The ways that lead to a nuclide, as a flow that begins in several places and ends there. Each goes back as nature
   * does, to what is as old as the Earth, or else a few steps along the most frequent decays.
   */
  waysTo(nuclide: Nuclide, isWanted: (from: Nuclide) => boolean = () => true): Flow {
    const rank = (a: Origin, b: Origin) =>
      Number(this.#isNatural(b.from)) - Number(this.#isNatural(a.from)) || b.share - a.share || (b.from.halfLife?.seconds ?? 0) - (a.from.halfLife?.seconds ?? 0);
    const before = (x: Nuclide, least: number) => this.parents(x).filter(({ from, share }) => from.year && share > least && isWanted(from)).sort(rank);
    const into = new Map<Nuclide, FlowEdge[]>();
    const seen = new Set([nuclide]);
    for (const first of before(nuclide, 0.05).slice(0, 3)) {
      let next: Origin | undefined = first;
      let to = nuclide;
      for (let steps = 1; next; steps++) {
        into.set(to, [...(into.get(to) ?? []), { ...next, probability: next.share }]);
        to = next.from;
        if (seen.has(to)) break;
        seen.add(to);
        if (isPrimordial(to)) break;
        const natural = this.#isNatural(to);
        next = natural || steps < 5 ? before(to, 0.5).find(({ from }) => !seen.has(from) && (!natural || this.#isNatural(from))) : undefined;
      }
    }
    const nuclides: Nuclide[] = [];
    const visit = (x: Nuclide) => {
      if (nuclides.includes(x)) return;
      for (const { from } of into.get(x) ?? []) visit(from);
      nuclides.push(x);
    };
    visit(nuclide);
    return { nuclides, edges: nuclides.flatMap((x) => into.get(x) ?? []), reached: new Map(nuclides.map((x) => [x, 1])) };
  }
}
