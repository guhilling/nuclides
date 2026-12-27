import type { Lang } from './model/format.ts';

/** Every setting with its possible values; the first is what a new visitor sees. */
export const OPTIONS = {
  view: ['table', 'flat', 'space'],
  colour: ['decay', 'life', 'year', 'binding'],
  lang: ['de', 'en'],
  scheme: ['dark', 'light', 'auto'],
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
} as const satisfies Record<string, readonly (string | boolean)[]>;

export type Key = keyof typeof OPTIONS;
export type Settings = { [K in Key]: (typeof OPTIONS)[K][number] };

/** What the settings panel shows, in groups; the rest has its place elsewhere on the page. */
export const PANEL = {
  look: ['scheme', 'tiles', 'divided', 'primordial', 'predicted', 'magic', 'basin', 'previews'],
  views: ['height', 'stage', 'cells', 'cards'],
  decay: ['intro', 'playback', 'width', 'line', 'pace', 'follow', 'clicks'],
  timeline: ['history', 'stops', 'science', 'nobel', 'world', 'years'],
} as const satisfies Record<string, readonly Key[]>;

const STORE = 'nuclides';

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
  for (const [key, value] of [...Object.entries(saved ?? {}), ...asked] as [string, unknown][]) {
    if (isValid(key, value)) Object.assign(settings, { [key]: value });
  }
  return settings;
}

export function load(): Settings {
  let stored = null;
  try {
    stored = localStorage.getItem(STORE);
  } catch {
    // Storage is forbidden: the settings then last as long as the page.
  }
  return readSettings(stored, location.search, navigator.languages);
}

export function save(settings: Settings): void {
  // What was asked for in the address is now stored with the rest, and must not win again after a reload.
  if (location.search) window.history.replaceState(window.history.state, '', location.pathname + location.hash);
  try {
    localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    // As above.
  }
}
