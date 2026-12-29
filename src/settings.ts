import type { Lang } from './model/format.ts';
import { PROPERTIES, type Property } from './model/properties.ts';

/** All that an axis can show, the default first. */
const startingWith = (first: Property): readonly Property[] => [first, ...PROPERTIES.filter((x) => x !== first)];

/** Every setting with its possible values; the first is what a new visitor sees. */
export const OPTIONS = {
  view: ['table', 'flat', 'space', 'plot'],
  colour: ['decay', 'life', 'year', 'binding'],
  lang: ['de', 'en'],
  scheme: ['dark', 'light', 'auto'],
  legend: [true, false],
  tiles: ['classic', 'contrast'],
  divided: [true, false],
  primordial: [true, false],
  predicted: [true, false],
  magic: [true, false],
  previews: [true, false],
  height: ['life', 'valley'],
  stage: [true, false],
  cells: ['grid', 'bars'],
  cards: ['blue', 'grey'],
  basin: [false, true],
  intro: [true, false],
  playback: ['flow', 'swarm'],
  width: ['share', 'life'],
  line: ['accent', 'mode'],
  pace: ['1', '2', '0.5'],
  follow: [true, false],
  clicks: [true, false],
  history: ['elements', 'nuclides'],
  stops: [true, false],
  science: [true, false],
  nobel: [true, false],
  world: [true, false],
  years: ['1', '2', '4'],
  strip: ['chain', 'amounts'],
  footer: [true, false],
  vi: [true, false],
  ascii: [false, true],
  plotX: startingWith('a'),
  plotY: startingWith('binding'),
  bars: [false, true],
  plotFront: startingWith('sn'),
  plotBack: ['sp', 'none', ...PROPERTIES.filter((x) => x !== 'sp')] as readonly (Property | 'none')[],
} as const satisfies Record<string, readonly (string | boolean)[]>;

/**
 * What a click on the scheme's button leads to, as on hilling.it: first what the system does not show, so that the
 * click always changes the page, then the system's own, then whatever the system says.
 */
export function nextScheme(scheme: Settings['scheme'], isSystemDark: boolean): Settings['scheme'] {
  const [other, own] = isSystemDark ? (['light', 'dark'] as const) : (['dark', 'light'] as const);
  return scheme === 'auto' ? other : scheme === other ? own : 'auto';
}

export type Key = keyof typeof OPTIONS;
export type Settings = { [K in Key]: (typeof OPTIONS)[K][number] };

/** What the settings panel shows, in groups; the rest has its place elsewhere on the page. */
export const PANEL = {
  look: ['tiles', 'divided', 'primordial', 'predicted', 'magic', 'basin', 'previews'],
  views: ['height', 'stage', 'cells', 'cards', 'ascii'],
  decay: ['intro', 'playback', 'width', 'line', 'pace', 'follow', 'clicks'],
  timeline: ['history', 'stops', 'science', 'nobel', 'world', 'years'],
  keyboard: ['vi'],
} as const satisfies Record<string, readonly Key[]>;

/** What the normal mode lets visitors choose; everything else keeps its default there. */
export const PLAIN: readonly Key[] = ['view', 'lang', 'scheme', 'legend', 'footer', 'strip'];
const NERDY = (Object.keys(OPTIONS) as Key[]).filter((key) => !PLAIN.includes(key));

/** Whatever changes colours is not remembered: both modes always start with the same ones, those of the normal mode. */
const PASSING: readonly string[] = ['colour', 'tiles', 'divided', 'primordial', 'cards', 'line', 'stage', 'basin'] satisfies Key[];

const STORE = 'nuclides';
const MODE = 'nuclides-mode';

const isValid = (key: string, value: unknown): boolean =>
  Object.hasOwn(OPTIONS, key) && (OPTIONS[key as Key] as readonly unknown[]).includes(value);

/**
 * The defaults, changed by what the visitor chose before, and that by the address: `?view=table&lang=en`
 * is a link to that view. Anything unknown is ignored.
 */
export function readSettings(stored: string | null, address: string, languages: readonly string[]): Settings {
  const settings = Object.fromEntries(Object.entries(OPTIONS).map(([key, values]) => [key, values[0]])) as Settings;
  settings.lang = languages.map((tag) => tag.slice(0, 2)).find((tag): tag is Lang => tag === 'de' || tag === 'en') ?? 'en';
  let saved: unknown;
  try {
    saved = JSON.parse(stored ?? '{}');
  } catch {
    saved = {};
  }
  const asked = [...new URLSearchParams(address)].map(([key, value]) => [key, value === 'true' ? true : value === 'false' ? false : value]);
  const kept = Object.entries(saved ?? {}).filter(([key]) => !PASSING.includes(key));
  for (const [key, value] of [...kept, ...asked] as [string, unknown][]) {
    if (isValid(key, value)) Object.assign(settings, { [key]: value });
  }
  return settings;
}

/** What the normal mode makes of the settings: what it does not offer has its default, unless the address asks for it. */
export function plain(settings: Settings, address: string): Settings {
  const asked = new URLSearchParams(address);
  const defaults = NERDY.filter((key) => !asked.has(key)).map((key) => [key, OPTIONS[key][0]]);
  // The plot belongs to the nerd mode.
  const view = settings.view === 'plot' && !asked.has('view') ? OPTIONS.view[0] : settings.view;
  return { ...settings, ...Object.fromEntries(defaults), view };
}

/** Each mode has an address of its own; at the plain one, the visitor's last choice counts. */
export function isNerd(): boolean {
  if (/^\/nerd\/?$/.test(location.pathname)) return true;
  try {
    return localStorage.getItem(MODE) === 'nerd';
  } catch {
    return false;
  }
}

export function saveMode(nerd: boolean): void {
  try {
    localStorage.setItem(MODE, nerd ? 'nerd' : 'normal');
  } catch {
    // As below.
  }
}

/**
 * Settings are stored with the first change of one, and when a tour ends. A link that asks for some knows what it wants
 * to show; anything else in an address, such as what Facebook adds, says nothing.
 */
export const isFirstVisit = (stored: string | null, address: string): boolean =>
  stored === null && ![...new URLSearchParams(address).keys()].some((key) => Object.hasOwn(OPTIONS, key));

export function readStored(): string | null {
  try {
    return localStorage.getItem(STORE);
  } catch {
    // Storage is forbidden: the settings then last as long as the page.
    return null;
  }
}

export function load(nerd: boolean): Settings {
  const settings = readSettings(readStored(), location.search, navigator.languages);
  return nerd ? settings : plain(settings, location.search);
}

export function save(settings: Settings, nerd: boolean): void {
  // What was asked for in the address is now stored with the rest, and must not win again after a reload.
  if (location.search) window.history.replaceState(window.history.state, '', location.pathname + location.hash);
  try {
    // The normal mode leaves alone what was chosen in the other.
    const before = readSettings(localStorage.getItem(STORE), '', []);
    const kept = nerd ? [] : NERDY.map((key) => [key, before[key]]);
    localStorage.setItem(STORE, JSON.stringify({ ...settings, ...Object.fromEntries(kept) }));
  } catch {
    // As above.
  }
}
