import { expect, it } from 'vitest';
import { TOURS, type Step } from '../content/tours.ts';
import file from '../data/nuclides.json';
import { Chart } from './chart.ts';
import type { NuclideFile } from './load.ts';
import { markedBy, momentAt, stopsOf } from './tour.ts';

const chart = new Chart(file as unknown as NuclideFile);
const step = (id: string, more: Partial<Step> = {}): Step => ({ id, de: `${id} de`, en: `${id} en`, ...more });
const steps = [
  step('C-12', { mark: ['C-12'], settings: { view: 'flat' } }),
  step('C-12', { goesOn: true, point: 'strip' }),
  step('C-12', { goesOn: true, settings: { strip: 'amounts' }, whole: true }),
  step('C-14', { mark: ['C-14'] }),
  step('C-14', { goesOn: true, play: true }),
  step('C-14', { goesOn: true, mark: ['N-14'] }),
];

it('puts the steps together that belong to one stop', () => {
  expect(stopsOf(steps).map((stop) => stop.length)).toEqual([3, 3]);
  expect(momentAt(steps, 4)).toMatchObject({ stop: 2, stops: 2, begin: 3 });
});

it('keeps what a step does not name, but only within the stop, and points only for one step', () => {
  expect(momentAt(steps, 1)).toMatchObject({ mark: ['C-12'], settings: { view: 'flat' }, point: 'strip', whole: false });
  expect(momentAt(steps, 2)).toMatchObject({ mark: ['C-12'], settings: { view: 'flat', strip: 'amounts' }, whole: true });
  expect(momentAt(steps, 2).point).toBeUndefined();
  expect(momentAt(steps, 3)).toMatchObject({ mark: ['C-14'], settings: {}, whole: false });
});

it('highlights the whole chain while it plays, unless the step says what to look at', () => {
  expect(momentAt(steps, 3).hasPlayed).toBe(false);
  expect(momentAt(steps, 4)).toMatchObject({ mark: undefined, hasPlayed: true });
  expect(momentAt(steps, 5)).toMatchObject({ mark: ['N-14'], hasPlayed: true });
});

it('finds nuclides, elements and all that are stable', () => {
  expect(markedBy(['C-14', 'He'], chart).map(({ id }) => id)).toEqual(expect.arrayContaining(['C-14', 'He-3', 'He-4']));
  expect(markedBy(['stable'], chart).every(({ stable }) => stable)).toBe(true);
  expect(markedBy(['stable'], chart).length).toBeGreaterThan(200);
});

it('has tours that begin with a stop, highlight only what there is, and offer more to read than Wikipedia', () => {
  for (const { id, steps, reading, watch } of TOURS) {
    expect(steps[0]!.goesOn, id).toBeUndefined();
    steps.forEach((step, i) => {
      if (step.goesOn) expect(step.id, `${id} ${i}`).toBe(steps[i - 1]!.id);
      for (const name of step.mark ?? []) expect(markedBy([name], chart).length, `${id}: ${name}`).toBeGreaterThan(0);
    });
    for (const links of [reading.de, reading.en]) {
      expect(links.some(([, url]) => !url.includes('wikipedia.org')), id).toBe(true);
      for (const [, url] of links) expect(url).toMatch(/^https:/);
    }
    for (const lang of ['de', 'en'] as const) {
      // That series says nothing about these three subjects.
      expect(watch[lang].some(([name]) => name.startsWith('Periodic Videos: ')), id).toBe(!['gold', 'sun', 'clock'].includes(id));
      for (const [, url] of watch[lang]) expect(url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    }
  }
});
