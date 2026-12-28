import type { Chart } from '../model/chart.ts';
import { familyOf, type Family } from '../model/decay.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { bindingEnergy, isPrimordial, lifeScale } from '../model/scale.ts';
import type { Settings } from '../settings.ts';

/** Which step of the shared palette a tile gets. */
export const TILES: Record<Settings['tiles'], Record<Family, string>> = {
  classic: {
    alpha: 'yellow-light',
    'beta-minus': 'blue-soft',
    'beta-plus': 'red-soft',
    fission: 'green-soft',
    proton: 'orange-soft',
    neutron: 'violet-soft',
    cluster: 'magenta-strong',
    isomeric: 'teal-light',
  },
  // Apart in lightness as well, so that they stay apart without red and green (colours.test.ts).
  contrast: {
    alpha: 'yellow-light',
    'beta-minus': 'blue-strong',
    'beta-plus': 'orange-soft',
    fission: 'magenta-deep',
    proton: 'teal-soft',
    neutron: 'violet-light',
    cluster: 'red-strong',
    isomeric: 'emerald-tint',
  },
};

export const RAMP = ['yellow-tint', 'yellow-light', 'orange-soft', 'magenta-soft', 'magenta-strong', 'violet-strong', 'violet-deep', 'blue-deep'];

export interface Colours {
  dark: boolean;
  background: string;
  surface: string;
  /** Behind an element's isotopes in the periodic table, and around them. */
  card: { fill: string; rim: string };
  text: string;
  muted: string;
  accent: string;
  /** Around lines and labels, to set them off from the tiles. */
  halo: string;
  stable: string;
  unknown: string;
  /** Around the nuclide that was chosen; nothing else has it. */
  chosen: string;
  /** Around where its decays end. */
  goal: string;
  /** For what is not discovered yet. */
  dim: string;
  family: Record<Family, string>;
  ramp: string[];
}

/** Steps of the palette; each rim has at least three times the contrast to the page (colours.test.ts). */
export const CARDS: Record<Settings['cards'], Record<'light' | 'dark', [fill: string, rim: string]>> = {
  blue: { light: ['blue-tint', 'blue-strong'], dark: ['blue-deep', 'blue-soft'] },
  grey: { light: ['light-grey', 'grey'], dark: ['charcoal', 'grey-soft'] },
};

export function readColours({ tiles, cards }: Settings, stage: boolean): Colours {
  const style = getComputedStyle(document.documentElement);
  const role = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
  const step = (name: string) => style.getPropertyValue(`--palette-${name}`).trim();
  const dark = stage || luminance(role('background')) < 0.3;
  const family = Object.fromEntries(Object.entries(TILES[tiles]).map(([key, name]) => [key, step(name)])) as Colours['family'];
  return {
    dark,
    background: stage ? step('black') : role('background'),
    card: { fill: step(CARDS[cards][dark ? 'dark' : 'light'][0]), rim: step(CARDS[cards][dark ? 'dark' : 'light'][1]) },
    surface: stage ? step('charcoal') : role('surface'),
    text: stage ? step('light-grey') : role('text'),
    muted: stage ? step('mid-grey') : role('text-muted'),
    accent: stage ? step('light-blue') : role('accent'),
    halo: step(dark ? 'black' : 'white'),
    stable: step(dark ? 'white' : 'black'),
    unknown: step(dark ? 'grey-soft' : 'grey'),
    chosen: step(dark ? 'orange-soft' : 'logo-dot-dark'),
    goal: step(dark ? 'emerald-soft' : 'emerald-strong'),
    dim: step(dark ? 'charcoal' : 'grey-light'),
    family,
    ramp: RAMP.map(step),
  };
}

export const rgb = (hex: string): [number, number, number] => {
  const full = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
};

/** WCAG's relative luminance, from 0 to 1. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Black or white, whichever is easier to read on this colour. */
export const inkOn = (hex: string): string => (luminance(hex) > 0.179 ? '#000000' : '#ffffff');

/** The grey that is as bright as a colour. */
export const greyOf = (hex: string): string => mix('#ffffff', '#000000', luminance(hex) ** (1 / 2.2));

export function contrast(first: string, second: string): number {
  const [a, b] = [luminance(first), luminance(second)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const rims = new Map<string, string | null>();
/** The edge a tile needs to stand out from what is behind it; `null` where its own colour does (WCAG 1.4.11: 3 to 1). */
export function rimOn(fill: string, behind: string): string | null {
  const key = fill + behind;
  let rim = rims.get(key);
  if (rim === undefined) {
    const towards = luminance(behind) > 0.179 ? '#000000' : '#ffffff';
    let amount = 1;
    while (contrast(mix(fill, towards, amount), behind) < 3) amount -= 0.05;
    rims.set(key, (rim = amount === 1 ? null : mix(fill, towards, amount)));
  }
  return rim;
}

const mixed = new Map<string, string>();
/** `amount` of the first colour, the rest of the second. */
export function mix(first: string, second: string, amount: number): string {
  const part = Math.round(amount * 100) / 100;
  const key = first + second + part;
  let result = mixed.get(key);
  if (!result) {
    const [a, b] = [rgb(first), rgb(second)];
    result = '#' + a.map((value, i) => Math.round(value * part + b[i]! * (1 - part)).toString(16).padStart(2, '0')).join('');
    mixed.set(key, result);
  }
  return result;
}

const step = (value: number) => Math.min(7, Math.max(0, Math.floor(value * 8)));

/** Where a nuclide is on a scale from 0 to 1, for all colours but those of the decays; `null` where it is not known. */
export function levelOf(nuclide: Nuclide, by: Exclude<Settings['colour'], 'decay'>): number | null {
  if (by === 'year') return nuclide.year ? (nuclide.year - 1896) / 125 : null;
  if (by === 'life') return nuclide.halfLife || nuclide.stable ? lifeScale(nuclide) / 0.92 : null;
  // Almost all lie between 7 and 8.8 MeV; the light ones below share the palest colour.
  const energy = bindingEnergy(nuclide);
  return energy === null ? null : (energy - 7) / 1.8;
}

/** A tile's colour, by what the colours show. */
export function colourOf(nuclide: Nuclide, chart: Chart, by: Settings['colour'], colours: Colours): string {
  if (nuclide.stable && (by === 'decay' || by === 'life')) return colours.stable;
  if (by !== 'decay') {
    const level = levelOf(nuclide, by);
    return level === null ? colours.unknown : colours.ramp[step(level)]!;
  }
  const main = familiesOf(nuclide, chart)[0];
  return main ? colours.family[main[0]] : colours.unknown;
}

/** Every kind of decay with its share, the most frequent first. */
function familiesOf(nuclide: Nuclide, chart: Chart): [Family, number][] {
  const shares = new Map<Family, number>();
  for (const { mode, share } of chart.branches(nuclide)) shares.set(familyOf(mode), (shares.get(familyOf(mode)) ?? 0) + share);
  return [...shares].sort((a, b) => b[1] - a[1]);
}

export type Band = [colour: string, share: number];

/** How much of a tile is black where a nuclide is as old as the Earth: its name stands there. */
const ANCIENT = 0.5;

/** The parts of a tile from the top down; `null` where it has one colour only. */
export function partsOf(nuclide: Nuclide, chart: Chart, colours: Colours, { colour, divided, primordial }: Settings): Band[] | null {
  if (colour !== 'decay') return null;
  const bands = divided ? bandsOf(nuclide, chart, colours) : null;
  if (!primordial || !isPrimordial(nuclide)) return bands;
  const below = bands ?? [[colourOf(nuclide, chart, 'decay', colours), 1] as Band];
  return [[colours.stable, ANCIENT], ...below.map(([colour, share]): Band => [colour, share * (1 - ANCIENT)])];
}

/** The colour of a tile at a height, from 0 at the top to 1. */
export function colourAt(bands: Band[], height: number): string {
  let from = 0;
  for (const [colour, share] of bands) if ((from += share) >= height) return colour;
  return bands.at(-1)![0];
}

/** The kinds of decay in a divided tile, the largest first: each with at least 3 %. */
function bandsOf(nuclide: Nuclide, chart: Chart, colours: Colours): Band[] | null {
  const large = familiesOf(nuclide, chart).filter(([, share]) => share >= 0.03);
  if (large.length < 2) return null;
  const sum = large.reduce((total, [, share]) => total + share, 0);
  return large.map(([family, share]) => [colours.family[family], share / sum]);
}

/** A rim around a tile: bright, and dark around it, to show on any neighbour. Inside, the tile keeps its colour. */
export function drawMark(g: CanvasRenderingContext2D, colours: Colours, corners: readonly (readonly [number, number])[], size: number, rim = colours.text): void {
  const width = Math.max(1.3, Math.min(3, size * 0.16));
  const tile = new Path2D();
  for (const [x, y] of corners) tile.lineTo(x, y);
  tile.closePath();
  const outside = new Path2D(tile);
  outside.rect(-1e5, -1e5, 2e5, 2e5);
  g.save();
  g.clip(outside, 'evenodd');
  g.lineJoin = 'round';
  for (const [colour, reach] of [[colours.background, 2], [rim, 1]] as const) {
    g.strokeStyle = colour;
    g.lineWidth = 2 * width * reach;
    g.stroke(tile);
  }
  g.restore();
}
