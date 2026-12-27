import type { Chart, Flow } from '../model/chart.ts';
import { schedule, swarm, TRAVEL, type Atom, type Schedule } from '../model/playback.ts';
import type { Nuclide } from '../model/nuclide.ts';

/** Plays the decay of one nuclide. Time is in milliseconds at normal speed. */
export class Player {
  readonly schedule: Schedule;
  readonly atoms: Atom[];
  readonly #swarming: boolean;
  /** When a nucleus decays: that is when a Geiger counter clicks. */
  readonly #decays: number[];
  time = 0;
  running = true;

  constructor(chart: Chart, start: Nuclide, flow: Flow, swarming: boolean) {
    this.#swarming = swarming;
    this.schedule = schedule(flow);
    this.atoms = swarming ? swarm(chart, start, 100) : [];
    this.#decays = (
      swarming ? this.atoms.flatMap(({ stops }) => stops.slice(1).map(({ at }) => at - TRAVEL)) : this.schedule.edges.map(({ start: at }) => at)
    ).sort((a, b) => a - b);
  }

  get length(): number {
    return this.#swarming ? Math.max(...this.atoms.map(({ stops }) => stops.at(-1)!.at)) : this.schedule.length;
  }

  get isDone(): boolean {
    return this.time >= this.length;
  }

  /** Goes on by so many milliseconds; returns how many nuclei decayed meanwhile. */
  advance(by: number): number {
    const before = this.time;
    this.time = Math.min(this.length, before + by);
    return this.#decays.filter((at) => at > before && at <= this.time).length;
  }

  /** Back to the arrival before, and rests there. */
  back(): void {
    this.running = false;
    this.time = this.#decays.map((at) => at + TRAVEL).filter((at) => at < this.time - 1).at(-1) ?? 0;
  }

  /** On to the next arrival, and rests there. */
  step(): number {
    this.running = false;
    const next = this.#decays.find((at) => at + TRAVEL > this.time + 1);
    return this.advance((next === undefined ? this.length : next + TRAVEL) - this.time);
  }

  get atomsLeft(): number {
    return this.atoms.filter(({ stops }) => stops.at(-1)!.at > this.time).length;
  }

  /** What holds most of the light at the moment, for the line of text. */
  current({ nuclides, reached }: Flow): Nuclide {
    const there = nuclides.filter((x) => (this.schedule.arrivals.get(x) ?? Infinity) <= this.time);
    return there.filter((x) => reached.get(x)! > 0.3).at(-1) ?? there.at(-1)!;
  }
}

/** The click of a Geiger counter: a very short burst of noise. */
export class Clicker {
  #audio: AudioContext | undefined;

  /** Browsers allow sound only once the visitor has clicked or typed; to be called then. */
  wake(): void {
    this.#audio ??= new AudioContext();
    if (this.#audio.state !== 'running') void this.#audio.resume();
  }

  click(count: number): void {
    const audio = this.#audio;
    // Before that, clicks are dropped: they would all sound at once later.
    if (audio?.state !== 'running') return;
    for (let i = 0; i < Math.min(count, 6); i++) {
      const buffer = audio.createBuffer(1, audio.sampleRate * 0.012, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let k = 0; k < data.length; k++) data[k] = (Math.random() * 2 - 1) * Math.exp((-6 * k) / data.length);
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = 0.25;
      source.connect(gain).connect(audio.destination);
      source.start(audio.currentTime + i * 0.018 * Math.random());
    }
  }
}

