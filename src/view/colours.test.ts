import palette from '@guhilling/design/palette.json';
import { describe, expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import type { NuclideFile } from '../model/load.ts';
import { readSettings } from '../settings.ts';
import { contrast, rimOn, colourAt, inkOn, luminance, mix, partsOf, rgb, TILES, CARDS, type Colours } from './colours.ts';

/** How the colours look with each colour vision deficiency (Machado, Oliveira, Fernandes 2009, severity 1). */
const VISION = {
  full: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

const all = JSON.stringify(palette);
const hex = (name: string) => {
  const found = new RegExp(`"${name}"[^#]{0,40}(#[0-9a-fA-F]{6})`).exec(all)?.[1];
  if (!found) throw new Error(`Not in the palette: ${name}`);
  return found;
};

function oklab(colour: string, m: number[]): [number, number, number] {
  const linear = rgb(colour).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const [r, g, b] = [0, 3, 6].map((i) => Math.min(1, Math.max(0, m[i]! * linear[0]! + m[i + 1]! * linear[1]! + m[i + 2]! * linear[2]!))) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * M - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * M + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * M - 0.808675766 * s,
  ];
}

describe('the easy-to-tell-apart tiles', () => {
  // An isomeric transition colours only lines and chains, never a tile of the chart.
  const names = Object.entries(TILES.contrast).filter(([family]) => family !== 'isomeric');
  it.each(Object.entries(VISION))('%s', (_, matrix) => {
    const close = names.flatMap(([a, first], i) =>
      names.slice(i + 1).map(([b, second]) => {
        const [p, q] = [oklab(hex(first), matrix), oklab(hex(second), matrix)];
        return [`${a}/${b}`, Math.round(100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))] as const;
      }),
    ).filter(([, distance]) => distance < 8);
    expect(close).toEqual([]);
  });
});

it('writes on every tile colour with enough contrast', () => {
  for (const name of [...Object.values(TILES.classic), ...Object.values(TILES.contrast)]) {
    const [tile, ink] = [luminance(hex(name)), luminance(inkOn(hex(name)))];
    expect((Math.max(tile, ink) + 0.05) / (Math.min(tile, ink) + 0.05), name).toBeGreaterThan(4.5);
  }
});

it('sets the cards of the periodic table off from the page', () => {
  for (const [name, { light, dark }] of Object.entries(CARDS)) {
    expect(1.05 / (luminance(hex(light[1])) + 0.05), name).toBeGreaterThan(3);
    expect((luminance(hex(dark[1])) + 0.05) / 0.05, name).toBeGreaterThan(3);
    for (const [fill, ink] of [[light[0], 'black'], [dark[0], 'light-grey']] as const) {
      const [a, b] = [luminance(hex(fill)), luminance(hex(ink))];
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), name).toBeGreaterThan(4.5);
    }
  }
});

it('mixes', () => expect(mix('#ff0000', '#0000ff', 0.5)).toBe('#800080'));

describe('the parts of a tile', () => {
  const chart = new Chart(file as unknown as NuclideFile);
  const colours = { stable: 'black', unknown: 'grey', family: { alpha: 'yellow', 'beta-minus': 'blue', 'beta-plus': 'red' } } as unknown as Colours;
  const settings = readSettings(null, '', ['de']);
  const parts = (id: string, part = {}) => partsOf(chart.get(id)!, chart, colours, { ...settings, ...part });

  it('starts with black where a radioactive nuclide is as old as the Earth', () => {
    expect(parts('Th-232')).toEqual([['black', 0.5], ['yellow', 0.5]]);
    expect(parts('K-40')!.map(([colour]) => colour)).toEqual(['black', 'blue', 'red']);
    expect(parts('Th-232', { primordial: false })).toBeNull();
    // Found in nature, but only as daughters of older ones; and stable.
    expect(parts('Th-230')).toBeNull();
    expect(parts('Pb-208')).toBeNull();
  });
  it('has none when the colours show something else', () => expect(parts('Th-232', { colour: 'life' })).toBeNull());
  it('knows the colour at each height', () => {
    expect([0.2, 0.72].map((at) => colourAt(parts('Th-232')!, at))).toEqual(['black', 'yellow']);
  });
});

it('gives a tile a rim only where its own colour does not stand out', () => {
  expect(rimOn('#3aaaff', '#000000')).toBeNull();
  for (const [fill, behind] of [['#f0cd1e', '#ffffff'], ['#3aaaff', '#dff0ff'], ['#06426b', '#000000']] as const) expect(contrast(rimOn(fill, behind)!, behind)).toBeGreaterThanOrEqual(3);
});
