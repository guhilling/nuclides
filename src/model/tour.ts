import type { Step } from '../content/tours.ts';
import type { Chart } from './chart.ts';
import type { Nuclide } from './nuclide.ts';

/** The steps of each stop. */
export function stopsOf(steps: Step[]): Step[][] {
  const stops: Step[][] = [];
  for (const step of steps) step.goesOn ? stops.at(-1)!.push(step) : stops.push([step]);
  return stops;
}

/** All that holds at one step of a tour, with what it takes over from those before it in the same stop. */
export interface Moment extends Pick<Step, 'id' | 'mark' | 'point' | 'way'> {
  /** Which stop, from 1, of how many. */
  stop: number;
  stops: number;
  /** The first step of the stop. */
  begin: number;
  settings: NonNullable<Step['settings']>;
  whole: boolean;
  /** The decay of this stop has been played, or begins to. */
  hasPlayed: boolean;
}

export function momentAt(steps: Step[], at: number): Moment {
  let begin = at;
  while (steps[begin]!.goesOn) begin--;
  const { id, point } = steps[at]!;
  const moment: Moment = { id, point, stop: stopsOf(steps.slice(0, at + 1)).length, stops: stopsOf(steps).length, begin, settings: {}, whole: false, hasPlayed: false };
  for (const { settings, mark, way, whole, play } of steps.slice(begin, at + 1)) {
    Object.assign(moment.settings, settings);
    // A decay that plays is what to look at, and so is the whole chart, until something else is named.
    if (mark || play) [moment.mark, moment.whole] = [mark, false];
    if (whole) moment.whole = true;
    if (way) moment.way = way;
    moment.hasPlayed ||= play === true;
  }
  return moment;
}

/** The nuclides that a tour highlights by these names. */
export const markedBy = (names: string[], chart: Chart): Nuclide[] =>
  names.flatMap((name) => {
    const nuclide = chart.get(name);
    return nuclide ? [nuclide] : chart.ground.filter(({ symbol, stable }) => (name === 'stable' ? stable : symbol === name));
  });
