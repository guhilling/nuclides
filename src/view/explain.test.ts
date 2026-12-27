import { expect, it } from 'vitest';
import { TEXTS } from '../content/texts.ts';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { signAt } from './explain.ts';
import { chainCurve, routeCurve, type Focus } from './overlay.ts';
import type { Arrow, Point, Scene } from './scene.ts';

const chart = new Chart(file as unknown as NuclideFile);
const get = (id: string): Nuclide => chart.get(id)!;
/** Large tiles, 60 pixels each. */
const scene = { unit: 60, bend: 0.22, centre: ({ z, n }: Nuclide): Point => [n * 60, -z * 60] } as unknown as Scene;
const focusOn = (id: string): Focus => ({ nuclide: get(id), flow: chart.flow(get(id), 0.001), isInto: false });
const at = (focus: Focus, point: Point, arrows: Arrow[] = []) => signAt(scene, focus, arrows, 'fuses', TEXTS.en, 'en', point);

it('explains a line of the chain', () => {
  const point = chainCurve(scene, get('U-238'), get('Th-234')).at(0.5);
  expect(at(focusOn('U-238'), point)).toMatch(/^U-238 → Th-234 · Alpha/);
});

it('explains the star of a fission beside its nuclide, but not on it', () => {
  const [x, y] = scene.centre(get('Fm-258'));
  expect(at(focusOn('Fm-258'), [x + 18, y])).toContain(TEXTS.en.emits.fission);
  expect(at(focusOn('Fm-258'), [x, y])).toBeNull();
});

it('explains an arrow of an area once it is drawn', () => {
  const [from, to] = [get('H-1'), get('He-3')];
  const point = routeCurve(scene, from, to).at(0.5);
  const arrow = { from, to, isDecay: false, isAside: false, done: 1 };
  const alone: Focus = { nuclide: from, flow: { nuclides: [from], edges: [], reached: new Map() }, isInto: false };
  expect(at(alone, point, [arrow])).toBe('H-1 → He-3: fuses');
  expect(at(alone, point, [{ ...arrow, done: 0 }])).toBeNull();
});
