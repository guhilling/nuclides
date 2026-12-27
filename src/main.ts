import '@fontsource-variable/inter-tight';
import '@fontsource-variable/source-sans-3';
import '@guhilling/design/palette.css';
import '@guhilling/design/themes.css';
import '@guhilling/design/layout.css';
import './style.css';
import { AREAS, GROUPS, membersOf, remarkOn, type Area } from './content/areas.ts';
import { ELEMENTS } from './content/elements.ts';
import { TEXTS } from './content/texts.ts';
import file from './data/nuclides.json';
import { Chart } from './model/chart.ts';
import { daughterOf, familyOf, type Family } from './model/decay.ts';
import { formatShare, lifeOf, signOf } from './model/format.ts';
import { History, LAST_YEAR } from './model/history.ts';
import type { NuclideFile } from './model/load.ts';
import type { Nuclide } from './model/nuclide.ts';
import { find as findNuclide } from './model/search.ts';
import { nextScheme, isNerd, load, OPTIONS, readSettings, save, saveMode, type Settings } from './settings.ts';
import { drawAmounts } from './view/amounts-chart.ts';
import { ChartScene } from './view/chart-scene.ts';
import { drawMark, greyOf, colourOf, inkOn, mix, partsOf, readColours, type Band, type Colours } from './view/colours.ts';
import { describe } from './view/details.ts';
import { find, h, rebuild } from './view/dom.ts';
import { Guide } from './view/guide.ts';
import { icon } from './view/icons.ts';
import { drawGlow, drawHint, drawOverlay, drawRoute, type Focus } from './view/overlay.ts';
import { helpPanel, settingsPanel, toursPanel } from './view/panels.ts';
import { Clicker, Player } from './view/player.ts';
import { explainOnHover } from './view/tips.ts';
import { picker } from './view/picker.ts';
import { articleOf, preview } from './view/preview.ts';
import { BEHIND, FAINT, START, type Camera, type Look, type Scene } from './view/scene.ts';
import { drawChain } from './view/strip.ts';
import { TableScene } from './view/table-scene.ts';
import { Timeline } from './view/timeline.ts';

const chart = new Chart(file as unknown as NuclideFile);
const root = document.documentElement;
const flatScene = new ChartScene(chart);
const tableScene = new TableScene(chart);
const clicker = new Clicker();
for (const type of ['click', 'keydown'] as const) addEventListener(type, () => { if (settings.clicks) clicker.wake(); }, { capture: true });
const names = { de: ELEMENTS.map(({ name }) => name.de), en: ELEMENTS.map(({ name }) => name.en) };
const elementYears = ELEMENTS.map(({ year }) => year);
const [base, over] = [find<HTMLCanvasElement>('#base'), find<HTMLCanvasElement>('#over')];
const [map, strip, details] = [find('#map'), find('#strip'), find('#details')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Can be linked to: `?area=medicine`. Read before a change of settings clears the address. */
let area: Area | null = AREAS.find(({ id }) => id === new URLSearchParams(location.search).get('area')) ?? null;
let members: Set<Nuclide> | null = area && new Set(membersOf(area, chart));
let nerd = isNerd();
let settings = load(nerd);
/** The nuclide the address names, if there is one. */
function asked(): Nuclide | undefined {
  try {
    return chart.get(decodeURIComponent(location.hash.slice(1)));
  } catch {
    // A damaged link.
    return undefined;
  }
}
/** The four long decay series: uranium-radium, uranium-actinium, thorium and neptunium. */
const SERIES = ['U-238', 'U-235', 'Th-232', 'Np-237'];
/** A visit that no link leads to a nuclide starts with one of them; a reload counts as such a visit too. */
const isOpening = !area && !asked() || window.history.state === 'opening';
const hasIntro = isOpening && settings.intro && !calm.matches;
let selected = (isOpening ? undefined : asked()) ?? (area && chart.get(area.start)) ?? chart.get(hasIntro ? SERIES[Math.floor(Math.random() * SERIES.length)]! : 'U-238')!;
let hovered: Nuclide | null = null;
/** The nuclide the pointer has rested on. */
let settled: Nuclide | null = null;
let family: Family | null = null;
let player: Player | null = null;
/** The series played at the start gives the map back by itself. */
let isIntro = false;
let history = new History(chart.ground, elementYears, settings.history);
let camera: Camera = { ...START, tilt: settings.view === 'space' ? 1 : 0 };
/** Where the camera was before it moved closer to a chain. */
let away: Camera | null = null;
/** Of the page; the map has its own when it is a dark stage. */
let pageColours: Colours;
let look: Look;
let basin: Set<Nuclide> | null = null;

const texts = () => TEXTS[settings.lang];
const scene = (): Scene => (settings.view === 'table' ? tableScene : flatScene);
const focused = () => (player ? selected : (settled ?? selected));

/** The finest ways are left out of the drawing; the list of decays names them all. */
const LEAST = 1e-3;
const focusCache = new Map<Nuclide, Focus>();
function focusOn(nuclide: Nuclide): Focus {
  let focus = focusCache.get(nuclide);
  if (!focus) {
    const origins = chart.parents(nuclide).filter(({ from, share }) => from.year && share > 0.05);
    focus = { nuclide, flow: chart.flow(nuclide, LEAST), origins };
    focusCache.set(nuclide, focus);
  }
  return focus;
}

// ---- Drawing ----

const families = new Map<Nuclide, Set<string>>();
/** The families of the decays a nuclide shows more than a trace of; asked for every tile of every frame. */
function familiesOf(nuclide: Nuclide): Set<string> {
  let found = families.get(nuclide);
  if (!found) families.set(nuclide, (found = new Set(chart.branches(nuclide).filter(({ share }) => share >= 0.03).map(({ mode }) => familyOf(mode)))));
  return found;
}

function prepare(): void {
  const stage = settings.view === 'space' && settings.stage;
  map.classList.toggle('stage', stage);
  map.classList.toggle('table', settings.view === 'table');
  pageColours = readColours(settings, false);
  const colours = stage ? readColours(settings, true) : pageColours;
  const fills = new Map<Nuclide, string>();
  const bands = new Map<Nuclide, Band[] | null>();
  const isAhead = (nuclide: Nuclide) => nuclide.year !== null && !history.isKnown(nuclide, timeline.year);
  const isOutside = (nuclide: Nuclide) => members !== null && !members.has(nuclide);
  const isDim = (nuclide: Nuclide) =>
    isAhead(nuclide) ||
    isOutside(nuclide) ||
    (family !== null && !familiesOf(nuclide).has(family)) ||
    (basin !== null && !basin.has(nuclide));
  // Around whole regions, rims would be a grid.
  const hasRims = () => members !== null && members.size <= 40;
  const greys = new Map<string, string>();
  const grey = (colour: string) => {
    let result = greys.get(colour);
    if (!result) greys.set(colour, (result = mix(greyOf(colour), colours.background, 0.5)));
    return result;
  };
  const fill = (nuclide: Nuclide) => {
    if (isAhead(nuclide)) return colours.dim;
    let result = fills.get(nuclide);
    if (!result) fills.set(nuclide, (result = colourOf(nuclide, chart, settings.colour, colours)));
    if (isOutside(nuclide)) return grey(result);
    // The stable ones have the strongest contrast of all, and would outshine what is chosen.
    return isDim(nuclide) ? mix(result, colours.background, nuclide.stable ? BEHIND - 0.2 : BEHIND) : result;
  };
  look = {
    colours,
    isOutside,
    settings,
    texts: texts(),
    names: names[settings.lang],
    fill,
    ink: (nuclide) => inkOn(fill(nuclide)),
    isDim,
    isMarked: (nuclide) => hasRims() && !isDim(nuclide),
    bands(nuclide) {
      if (isDim(nuclide)) return null;
      if (!bands.has(nuclide)) bands.set(nuclide, partsOf(nuclide, chart, colours, settings));
      return bands.get(nuclide)!;
    },
    opacity(nuclide) {
      if (nuclide.year === null) {
        if (!settings.predicted || timeline.year < LAST_YEAR) return 0;
        return isDim(nuclide) ? 0.5 : 0.65;
      }
      return history.isKnown(nuclide, timeline.year) ? 1 : FAINT;
    },
  };
}

/** For the parts of the page outside the map. */
const pageLook = (): Look => ({
  ...look,
  colours: pageColours,
  fill: (nuclide) => colourOf(nuclide, chart, settings.colour, pageColours),
});

let dirty = { base: true, over: true };
let frame = 0;
let last = 0;
function redraw(what: 'base' | 'over' = 'base'): void {
  dirty.over = true;
  if (what === 'base') dirty.base = true;
  frame ||= requestAnimationFrame(tick);
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ratio = devicePixelRatio || 1;
  const [width, height] = [Math.round(map.clientWidth * ratio), Math.round(map.clientHeight * ratio)];
  if (canvas.width !== width || canvas.height !== height) [canvas.width, canvas.height] = [width, height];
  const g = canvas.getContext('2d')!;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, map.clientWidth, map.clientHeight);
  return g;
}

const isPresent = () => timeline.year === LAST_YEAR;

function tick(now: number): void {
  frame = 0;
  // A frame can carry a time from just before the player was started.
  const passed = Math.max(0, Math.min(100, now - last));
  last = now;
  if (player?.running) {
    const decayed = player.advance(passed * Number(settings.pace));
    if (decayed && settings.clicks) clicker.click(decayed);
    if (player.isDone) player.running = false;
    showPlayer();
    redraw('over');
    // At the end of a chain the map is free again; a swarm's result stays to be seen.
    if (player.isDone && (isIntro || !player.atoms.length)) stop();
  }
  tableScene.hasNeutron = selected.z === 0;
  if (dirty.base) {
    scene().layout(map.clientWidth, map.clientHeight, camera, look);
    const g = context(base);
    if (isPresent()) drawGlow(g, scene(), selected, look);
    scene().draw(g, look);
  }
  if (dirty.over) {
    const g = context(over);
    let focus = focusOn(focused());
    // The neutron has no place in the periodic table that a line could start from.
    if (settings.view === 'table' && !tableScene.hasNeutron) focus = { ...focus, origins: focus.origins.filter(({ from }) => from.z > 0) };
    if (settings.view === 'table' && timeline.year === LAST_YEAR) {
      for (const z of new Set([focus.nuclide, ...focus.flow.nuclides].map((x) => x.z))) tableScene.outline(g, z, look.colours.accent, 3.5);
      tableScene.outline(g, selected.z, look.colours.chosen, 4);
    }
    if (isPresent()) drawMark(g, look.colours, scene().corners(selected), scene().unit, look.colours.chosen);
    if (area?.route) {
      // What decays into a nuclide has nothing to do with this way.
      focus = { ...focus, origins: [] };
      if (isPresent() && !player) drawRoute(g, scene(), area.route.steps.map(([from, to, kind]) => ({ from: chart.get(from)!, to: chart.get(to)!, isDecay: kind === 'decay' })), look);
    }
    // While the past is shown, the last choice would only be in the way.
    if (settled || isPresent()) drawOverlay(g, scene(), focus, look, player, selected);
    if (hovered && hovered !== settled && (hovered !== selected || !isPresent())) drawHint(g, scene(), hovered, look);
  }
  dirty = { base: false, over: Boolean(player?.running) };
}

/** Where the camera is on its way to; `null` when it rests. */
let heading: Camera | null = null;

/** Turns one view into another; at once for those who prefer less motion. A new move replaces the one before. */
function moveTo(target: Partial<Camera>): void {
  const from = { ...camera };
  const to = { ...(heading ?? camera), ...target };
  heading = to;
  const begin = performance.now();
  const move = (now: number) => {
    if (heading !== to) return;
    const t = calm.matches ? 1 : Math.max(0, Math.min(1, (now - begin) / 650));
    const k = t * t * (3 - 2 * t);
    camera = Object.fromEntries(Object.entries(to).map(([key, value]) => [key, from[key as keyof Camera] * (1 - k) + value * k])) as unknown as Camera;
    redraw();
    if (t < 1) requestAnimationFrame(move);
    else heading = null;
  };
  requestAnimationFrame(move);
}

// ---- Parts of the page ----

function showTop(): void {
  const t = texts();
  const told = (tip: string) => ({ 'data-tip': tip, 'aria-description': tip });
  const choice = <K extends 'view'>(key: K, label: string, options: Record<string, string>) =>
    h('div', { class: 'nav', role: 'group', 'aria-label': label }, Object.entries(options).map(([value, name]) => h('button', { 'data-value': value, 'aria-pressed': String(settings[key] === value), ...told(t.tips[value as Settings['view']]), onclick: () => change({ [key]: value }) }, name)));
  const search = h('input', { type: 'search', class: 'search', id: 'search', placeholder: t.search, 'aria-label': t.searchLabel, list: 'names', autocomplete: 'off', ...told(t.tips.search) });
  search.addEventListener('change', () => {
    const query = search.value.trim();
    if (!query) return;
    const found = findNuclide(chart, query, [names.de, names.en]);
    search.setCustomValidity(found ? '' : t.notFound(query));
    if (!found) search.reportValidity();
    else {
      search.value = '';
      select(found);
    }
  });
  search.addEventListener('input', () => search.setCustomValidity(''));
  const button = (name: string, label: string, action: () => void, tip = label) => h('button', { class: 'icon', 'aria-label': label, 'data-tip': tip, 'aria-description': tip === label ? null : tip, onclick: action }, icon(name));
  rebuild(find('#top'), [
    h('span', { class: 'name', 'aria-hidden': 'true' }, t.title),
    choice('view', t.viewLabel, t.views),
    picker({
      id: 'areas',
      label: t.areaLabel,
      tip: t.tips.areas,
      value: area?.id ?? '',
      groups: [
        { options: [['', t.areasAll]] },
        ...GROUPS.filter((group) => nerd || group !== 'nerdy' || area?.group === group).map((group) => ({ label: t.areaGroups[group], options: AREAS.filter((x) => x.group === group).map(({ id, title }): [string, string] => [id, title[settings.lang]]) })),
      ],
      onpick: explore,
    }),
    search,
    // What only the nerd mode has stands on the inside, so that nothing else moves.
    ...(nerd ? [h('div', { class: 'pick' }, h('span', { 'aria-hidden': 'true' }, t.colourLabel), picker({ id: 'colour', label: t.colourLabel, tip: t.tips.colour, value: settings.colour, groups: [{ options: OPTIONS.colour.map((value) => [value, t.colours[value]]) }], onpick: (value) => change({ colour: value as Settings['colour'] }) }))] : []),
    h('datalist', { id: 'names' }, names[settings.lang].slice(1).map((name) => h('option', { value: name }))),
    h(
      'div',
      { class: 'end' },
      nerd && button('settings', t.settingsLabel, () => openPanel('settings'), t.tips.settings),
      h('button', { class: 'quiet', ...told(t.tips.tours), onclick: () => openPanel('tours') }, t.tours),
      h('button', { class: 'quiet', id: 'nerd', 'aria-pressed': String(nerd), ...told(nerd ? t.tips.nerdOff : t.tips.nerd), onclick: () => setMode(!nerd) }, t.nerdMode),
      button('help', t.helpLabel, () => openPanel('help'), t.tips.help),
      button(settings.scheme, t.schemes[settings.scheme], () => change({ scheme: nextScheme(settings.scheme, matchMedia('(prefers-color-scheme: dark)').matches) }), t.tips.scheme),
      h('button', { class: 'quiet', lang: settings.lang === 'de' ? 'en' : 'de', ...told(t.tips.language), onclick: () => change({ lang: settings.lang === 'de' ? 'en' : 'de' }) }, t.otherLang),
    ),
  ]);
  find('#skip').textContent = t.skip;
  find('#title').textContent = t.title;
  find('#imprint').textContent = t.imprint;
  find('#privacy').textContent = t.privacy;
  over.setAttribute('aria-label', t.mapLabel);
  find('#zoom').replaceChildren(
    button('plus', t.zoomIn, () => zoom(1.6)),
    button('minus', t.zoomOut, () => zoom(1 / 1.6)),
    button('all', t.zoomReset, () => moveTo({ ...START, tilt: camera.tilt })),
  );
}

function showLegend(): void {
  const t = texts();
  const colours = pageColours;
  const square = (colour: string) => h('i', { style: `background:${colour}` });
  const items: Node[] = [];
  if (settings.colour === 'decay') {
    items.push(h('span', {}, square(colours.stable), t.stable));
    for (const key of ['beta-minus', 'beta-plus', 'alpha', 'fission', 'proton', 'neutron'] as const) {
      items.push(h('button', { 'aria-pressed': String(family === key), title: t.emits[key], onclick: () => filterBy(family === key ? null : key) }, square(colours.family[key]), t.families[key]));
    }
    if (settings.primordial) items.push(h('span', {}, square(`linear-gradient(${colours.stable} 50%, ${colours.family.alpha} 50%)`), t.primordial));
    if (family) items.push(h('button', { onclick: () => filterBy(null) }, t.legendAll));
  } else {
    const [first, , , end] = t.ramp[settings.colour];
    if (settings.colour === 'life') items.push(h('span', {}, square(colours.stable), t.stable));
    const inner = t.ramp[settings.colour].slice(1, 3).filter(Boolean);
    items.push(h('span', {}, first!, h('span', { class: 'ramp', title: inner.join(' · ') }, colours.ramp.map(square)), end!));
  }
  items.push(h('span', {}, square(colours.unknown), t.unknown));
  rebuild(find('#legend'), items);
}

function filterBy(next: Family | null): void {
  family = next;
  showLegend();
  redraw();
}

function showDetails(): void {
  rebuild(details, describe(focused(), chart, texts(), settings.lang, pageColours, toggle, settings.previews && isPinned, nerd));
  showPlay();
  showGlance();
  showArea();
}

/** What the chosen area is about, with its notable nuclides and what the one in focus is there for. */
function showArea(): void {
  const t = texts();
  const { lang } = settings;
  if (!area) return find('#area').replaceChildren();
  const remark = remarkOn(area, focused(), chart);
  const url = `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(area.article[lang].replaceAll(' ', '_'))}`;
  rebuild(find('#area'), [
    h('div', {}, h('h2', {}, area.title[lang]), h('p', {}, area.text[lang], ' ', h('a', { href: url, target: '_blank', rel: 'noreferrer' }, 'Wikipedia')),
      area.route && h('p', { class: 'route' }, h('b', {}, '→'), ` ${area.route.reaction[lang]} · `, h('b', { class: 'falls' }, '→'), ` ${t.routeDecay}`)),
    h(
      'div',
      {},
      area.items && h('ul', { class: 'chips' }, area.items.map(([id, de, en]) => h('li', {}, h('a', { href: `#${id}`, title: lang === 'de' ? de : en, 'aria-current': remark?.[0] === id && 'true' }, id)))),
      area.items && h('p', { class: 'remark' }, remark ? [h('b', {}, remark[0]), `: ${lang === 'de' ? remark[1] : remark[2]}`] : '\u00a0'),
    ),
    h('button', { class: 'icon', 'aria-label': t.areasAll, title: t.areasAll, onclick: () => explore('') }, icon('close')),
  ]);
}

/** What the camera has to show of the area: predicted nuclides only while they are drawn. */
const framed = () => [...members!].filter((x) => x.year !== null || settings.predicted);

/** Highlights an area and moves closer to it; an empty name ends that. */
function explore(id: string): void {
  guide.end();
  if (timeline.year < LAST_YEAR || timeline.isPlaying) timeline.stop();
  stop();
  area = AREAS.find((x) => x.id === id) ?? null;
  members = area && new Set(membersOf(area, chart));
  if (area) select(chart.get(area.start)!);
  showAll();
  moveTo(members ? closeTo(framed()) : { ...START, tilt: camera.tilt });
}

/**
 * What the pointer is on gets its name at once. The panel, the chain and the article follow only once the pointer has
 * rested there, and go back as slowly, so that nothing flickers while someone looks for a nuclide.
 *
 * The article of the chosen element stands in the panel until the pointer rests on another nuclide. Then that one's
 * stands at the lower right of the map, and the panel has none until the next choice.
 */
const REST = 1000;
let isPinned = true;
let resting = 0;
const glance = find('#glance');
let pointer = { x: 0, y: 0 };

function hover(nuclide: Nuclide | null): void {
  over.classList.toggle('over-nuclide', nuclide !== null);
  if (nuclide === hovered || player) return;
  hovered = nuclide;
  clearTimeout(resting);
  resting = window.setTimeout(settle, REST);
  redraw('over');
}

function settle(): void {
  if (hovered === settled) return;
  settled = hovered;
  if (settled && settled !== selected && settings.previews) isPinned = false;
  showDetails();
  redraw('over');
}

/** After a choice, only that counts. */
function forgetPointer(): void {
  clearTimeout(resting);
  hovered = settled = null;
  isPinned = true;
}

function showGlance(): void {
  const isNew = glance.hidden;
  glance.hidden = !settled || isPinned || Boolean(player) || !settings.previews;
  if (!settled || glance.hidden) return;
  const article = articleOf(settled.z);
  if (glance.dataset.article !== article + settings.lang) {
    glance.dataset.article = article + settings.lang;
    glance.replaceChildren(preview(article, texts(), settings.lang, { caption: false }));
  }
  // It must not cover what the pointer shows, and changes sides only for that.
  const { offsetWidth, offsetHeight } = glance;
  const isLow = pointer.y > map.clientHeight - offsetHeight - 30;
  if (isNew) glance.classList.remove('left');
  if (isLow && pointer.x > map.clientWidth - offsetWidth - 90) glance.classList.add('left');
  else if (isLow && pointer.x < offsetWidth + 40) glance.classList.remove('left');
}

function showStrip(): void {
  const t = texts();
  const { flow } = focusOn(selected);
  const chain = settings.strip === 'chain';
  const decays = flow.edges.length > 0;
  const title = !decays ? t.noDecay(selected.id) : chain ? t.chainOf(selected.id) : t.amountsOf(selected.id);
  const width = strip.clientWidth - 40;
  rebuild(strip, [
    h(
      'div',
      { class: 'head' },
      h('h2', {}, title),
      nerd && h('div', { class: 'nav', role: 'group', 'aria-label': t.stripLabel }, OPTIONS.strip.map((value) => h('button', { 'aria-pressed': String(settings.strip === value), onclick: () => change({ strip: value }) }, t.strips[value]))),
      !decays && !area?.route && focusOn(selected).origins.some(({ from }) => from.z > 0 || settings.view !== 'table') && h('span', { class: 'dashed' }, t.dashed),
      h('output', { id: 'now' }),
    ),
    ...(decays ? [chain ? drawChain(chart, flow, pageLook(), t, settings.lang, width) : drawAmounts(chart, selected, t, settings.lang, width)] : []),
  ]);
  showPlayer();
}

/** The one button that plays and pauses, beside the half-life. */
function showPlay(): void {
  const button = details.querySelector<HTMLElement>('#play');
  if (!button) return;
  const [name, label] = player?.running ? ['pause', texts().pause] : ['play', texts().play];
  if (button.dataset.icon === name) return;
  button.dataset.icon = name;
  button.setAttribute('aria-label', label);
  button.dataset.tip = texts().tips.play;
  button.setAttribute('aria-description', texts().tips.play);
  button.setAttribute('aria-keyshortcuts', 'Space');
  button.querySelector('.round')!.replaceChildren(icon(name));
}

/** Where the decay is: in the chain, and in words beside its title. */
function showPlayer(): void {
  showPlay();
  const now = find('#now');
  if (!player) {
    now.replaceChildren();
    for (const node of strip.querySelectorAll('.here, .waiting')) node.classList.remove('here', 'waiting');
    return;
  }
  const t = texts();
  const { flow } = focusOn(selected);
  const current = player.current(flow);
  const swarming = player.atoms.length > 0;
  const ways = chart.branches(current).filter(({ share }) => share >= LEAST);
  const text = player.isDone && swarming ? t.finished : swarming ? t.atomsLeft(player.atomsLeft) : current.stable ? `${current.id} · ${lifeOf(current, settings.lang)}` : t.playing(current.id, lifeOf(current, settings.lang));
  // One way out is explained; of several, each is named with its share.
  const more = swarming ? '' : ways.length === 1 ? t.emits[familyOf(ways[0]!.mode)] : ways.map(({ mode, to, share }) => `${signOf(mode)} ${formatShare(share * 100, settings.lang)} → ${to?.id ?? daughterOf(current, mode) ?? t.fissionTo}`).join(', ');
  if (now.dataset.text !== text + more || !now.hasChildNodes()) {
    now.dataset.text = text + more;
    now.replaceChildren(h('b', {}, text), more && ` · ${more}`);
  }
  for (const line of strip.querySelectorAll<SVGElement>('path[data-to]')) line.classList.toggle('waiting', !swarming && (player.schedule.arrivals.get(chart.get(line.dataset.to!)!) ?? 0) > player.time);
  for (const node of strip.querySelectorAll<SVGElement>('a[data-id]')) {
    const nuclide = chart.get(node.dataset.id!)!;
    node.classList.toggle('here', !swarming && nuclide === current);
    node.classList.toggle('waiting', !swarming && (player.schedule.arrivals.get(nuclide) ?? 0) > player.time);
  }
}

type PanelName = 'settings' | 'help' | 'tours';
let panel: PanelName | null = null;
let opener: HTMLElement | null = null;
const panelBox = h('dialog', { class: 'panel', id: 'panel' });
document.body.append(panelBox);
panelBox.addEventListener('close', () => {
  panel = null;
  opener?.focus();
});
function openPanel(which: PanelName): void {
  if (panel === which) return panelBox.close();
  panel = which;
  opener = document.activeElement as HTMLElement;
  showPanel();
  if (!panelBox.open) panelBox.show();
}
function showPanel(): void {
  const close = () => panelBox.close();
  const reset = () => {
    change(readSettings(null, '', navigator.languages));
    showPanel();
  };
  if (!panel) return;
  const contents = {
    help: () => helpPanel(texts(), close),
    settings: () => settingsPanel(settings, texts(), change, reset, close),
    tours: () => toursPanel(texts(), settings.lang, (tour) => { close(); explore(''); guide.start(tour); }, close),
  };
  panelBox.replaceChildren(...contents[panel]());
}

/** The visitor's own settings while a tour uses others, and those. */
let beforeTour: Settings | null = null;
let duringTour: Partial<Settings> = {};
const guide = new Guide(find('#cards'), {
  texts,
  lang: () => settings.lang,
  show(step) {
    if (timeline.year < LAST_YEAR || timeline.isPlaying) timeline.stop();
    beforeTour ??= settings;
    // Each stop starts from the visitor's own view, whatever the one before has changed.
    const { view, colour } = beforeTour;
    duringTour = { view, colour, strip: 'chain', ...step.settings };
    change(duringTour, false);
    select(chart.get(step.id)!);
    if (step.play) play();
  },
  onEnd() {
    // What the tour changed goes back; what visitors changed themselves stays.
    const own = Object.entries(duringTour).filter(([key, value]) => settings[key as keyof Settings] === value).map(([key]) => [key, beforeTour![key as keyof Settings]]);
    beforeTour = null;
    change(Object.fromEntries(own));
  },
});

const timeline = new Timeline(find('#timeline'), find('#cards'), {
  settings: () => settings,
  texts,
  history: () => history,
  change: (part) => {
    change(part);
    showPanel();
  },
  onYear: () => redraw(),
  onPlay: () => guide.end(),
});

// ---- What visitors do ----

function change(part: Partial<Settings>, keep = true): void {
  const before = settings;
  settings = { ...settings, ...part };
  if (keep) save(settings, nerd);
  const changed = (...keys: (keyof Settings)[]) => keys.some((key) => before[key] !== settings[key]);
  if (changed('playback')) stop();
  if (changed('history')) history = new History(chart.ground, elementYears, settings.history);
  if (changed('view')) {
    forgetPointer();
    // From and to the table there is nothing to turn.
    away = null;
    if (before.view === 'table' || settings.view === 'table') [heading, camera] = [null, { ...START, tilt: settings.view === 'space' ? 1 : 0 }];
    else moveTo({ ...START, tilt: settings.view === 'space' ? 1 : 0 });
  }
  if (changed('colour')) family = null;
  if (changed('lang', 'previews')) {
    timeline.clear();
    guide.render();
  }
  if (changed('lang') && panel) queueMicrotask(showPanel);
  showAll();
  if (changed('view') && members) moveTo(closeTo(framed()));
}

/** The mode is in the address, so that it can be linked to, and remembered for the next visit once it was chosen. */
function showMode(): void {
  const path = nerd ? '/nerd' : '/';
  if (location.pathname !== path) window.history.replaceState(window.history.state, '', path + location.search + location.hash);
}

function setMode(next: boolean): void {
  guide.end();
  nerd = next;
  saveMode(nerd);
  showMode();
  if (!nerd && area?.group === 'nerdy') explore('');
  change(load(nerd), false);
  if (panel === 'settings' && !nerd) panelBox.close();
  showPanel();
}

function showAll(): void {
  root.lang = settings.lang;
  root.dataset.theme = 'hilling';
  if (settings.scheme === 'auto') delete root.dataset.scheme;
  else root.dataset.scheme = settings.scheme;
  document.title = `${selected.id} · ${texts().title}`;
  basin = settings.basin ? chart.basin(selected) : null;
  prepare();
  showTop();
  showLegend();
  showDetails();
  showStrip();
  showPlayer();
  timeline.render();
  redraw();
}

function select(nuclide: Nuclide, trace: 'push' | 'replace' = 'push'): void {
  stop();
  selected = nuclide;
  forgetPointer();
  if (location.hash.slice(1) !== nuclide.id) window.history[`${trace}State`](null, '', `#${nuclide.id}`);
  document.title = `${nuclide.id} · ${texts().title}`;
  find('#status').textContent = `${nuclide.id}, ${lifeOf(nuclide, settings.lang)}`;
  basin = settings.basin ? chart.basin(selected) : null;
  details.scrollTop = 0;
  showDetails();
  showStrip();
  redraw();
}

/** Plays, pauses, goes on; from the start again when a swarm has arrived. */
function toggle(): void {
  if (!player || player.isDone) return play();
  player.running = !player.running;
  showPlayer();
  redraw('over');
}

function step(by: number): void {
  if (!player) return;
  const decayed = by > 0 ? player.step() : (player.back(), 0);
  if (decayed && settings.clicks) clicker.click(decayed);
  showPlayer();
  redraw('over');
}

// The arrows also step while the button that started the decay still has the focus.
details.addEventListener('keydown', (event) => {
  const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!by || !player || !(event.target as Element).closest('#play')) return;
  event.preventDefault();
  step(by);
});

function play(): void {
  const { flow } = focusOn(selected);
  if (!flow.edges.length) return;
  if (timeline.year < LAST_YEAR) timeline.stop();
  forgetPointer();
  if (settings.follow && !away) {
    away = heading ?? camera;
    moveTo(closeTo(flow.nuclides));
  }
  player = new Player(chart, selected, flow, settings.playback === 'swarm');
  last = performance.now();
  showDetails();
  showPlayer();
  redraw('over');
}

function stop(): void {
  isIntro = false;
  if (!player) return;
  player = null;
  if (away) moveTo(away);
  away = null;
  showPlayer();
  redraw('over');
}

/** The camera that shows these nuclides as large as sensible. */
function closeTo(nuclides: Nuclide[]): Partial<Camera> {
  const { clientWidth: w, clientHeight: h } = map;
  // Both scenes grow around the middle of the map.
  scene().layout(w, h, { ...(heading ?? camera), zoom: 1, x: 0, y: 0 }, look);
  const points = nuclides.map((x) => scene().centre(x)).map(([x, y]) => [x - w / 2, y - h / 2] as const);
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const largest = settings.view === 'table' ? 2.5 : 48 / scene().unit;
  const next = Math.max(1, Math.min(largest, (w * 0.62) / (right - left || 1), (h * 0.5) / (bottom - top || 1)));
  return next === 1 ? { zoom: 1, x: 0, y: 0 } : { zoom: next, x: (-(left + right) / 2) * next, y: (-(top + bottom) / 2) * next };
}

function zoom(factor: number, x = map.clientWidth / 2, y = map.clientHeight / 2): void {
  heading = null;
  away = null;
  const next = Math.max(1, Math.min(24, camera.zoom * factor));
  const k = next / camera.zoom;
  const [dx, dy] = [x - map.clientWidth / 2, y - map.clientHeight / 2];
  camera = next === 1 ? { ...camera, zoom: 1, x: 0, y: 0 } : { ...camera, zoom: next, x: dx - (dx - camera.x) * k, y: dy - (dy - camera.y) * k };
  redraw();
}

const visible = (nuclide: Nuclide | null) => (nuclide && look.opacity(nuclide) > FAINT ? nuclide : null);
const pointers = new Map<number, { x: number; y: number }>();
let drag: { x: number; y: number; camera: Camera; moved: boolean; apart: number } | null = null;
const apart = () => {
  const [a, b] = [...pointers.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
};
over.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  over.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
  drag = { x: event.offsetX, y: event.offsetY, camera, moved: pointers.size > 1, apart: apart() };
});
over.addEventListener('pointermove', (event) => {
  // The end of a press can get lost, for instance to a menu.
  if (!event.buttons) {
    pointers.clear();
    drag = null;
  }
  pointer = { x: event.offsetX, y: event.offsetY };
  if (!drag || !pointers.has(event.pointerId)) return hover(visible(scene().hit(event.offsetX, event.offsetY)));
  pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
  if (pointers.size === 2) {
    const now = apart();
    if (drag.apart) zoom(now / drag.apart, event.offsetX, event.offsetY);
    drag.apart = now;
    return;
  }
  const [dx, dy] = [event.offsetX - drag.x, event.offsetY - drag.y];
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true;
  heading = null;
  away = null;
  over.classList.add('dragging');
  camera =
    settings.view === 'space' && !event.shiftKey
      ? { ...camera, yaw: drag.camera.yaw + dx / 260, pitch: Math.max(0.15, Math.min(1.35, drag.camera.pitch - dy / 260)) }
      : { ...camera, x: drag.camera.x + dx, y: drag.camera.y + dy };
  redraw();
});
const release = (event: PointerEvent) => {
  pointers.delete(event.pointerId);
  over.classList.remove('dragging');
  const clicked = drag && !drag.moved && event.type === 'pointerup';
  drag = null;
  if (!clicked || timeline.skip()) return;
  const nuclide = visible(scene().hit(event.offsetX, event.offsetY));
  if (nuclide) select(nuclide);
};
over.addEventListener('pointerup', release);
over.addEventListener('pointercancel', release);
over.addEventListener('pointerleave', () => hover(null));
// What was under the pointer may have moved away.
for (const type of ['pointerdown', 'wheel']) over.addEventListener(type, () => hover(null), { passive: true });
over.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoom(Math.exp(-event.deltaY * 0.0016), event.offsetX, event.offsetY);
}, { passive: false });
over.addEventListener('keydown', (event) => {
  // Those are the browser's own: larger text, back, …
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  const arrow = arrows[event.key];
  if (arrow && player && arrow[0]) step(arrow[0]);
  else if (arrow) {
    let next = scene().neighbour(selected, ...arrow);
    while (next && !visible(next)) next = scene().neighbour(next, ...arrow);
    // Not every tile on the way is worth a step back in the browser.
    if (next) select(next, 'replace');
  } else if (event.key === 'Enter') toggle();
  else if (event.key === '+') zoom(1.4);
  else if (event.key === '-') zoom(1 / 1.4);
  else if (event.key === '0') moveTo({ ...START, tilt: camera.tilt });
  else return;
  event.preventDefault();
});
let isTabbed = false;
addEventListener('pointerdown', () => (isTabbed = false), { capture: true });
addEventListener('keydown', (event) => (isTabbed ||= event.key === 'Tab'), { capture: true });
/** The space bar plays from anywhere, except where it has a meaning of its own: in text, in panels, and on a control reached by Tab. */
function isForPlaying(event: KeyboardEvent): boolean {
  if (event.key !== ' ' || event.ctrlKey || event.metaKey || event.altKey || panelBox.open) return false;
  const target = event.target as HTMLElement;
  if (target.closest('.menu, [type=search]')) return false;
  return !isTabbed || !target.closest('button, a, summary, input');
}
addEventListener('keydown', (event) => {
  if (event.defaultPrevented || !isForPlaying(event)) return;
  event.preventDefault();
  if (!event.repeat) toggle();
});
// Some browsers press the focused button only now.
addEventListener('keyup', (event) => isForPlaying(event) && event.preventDefault());
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (panelBox.open) panelBox.close();
  else if (player) stop();
  else if (guide.isOpen) guide.end();
  else if (timeline.year < LAST_YEAR || timeline.isPlaying) timeline.stop();
  else if (area) explore('');
});
addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const id = (event.target as Element).closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1);
  const nuclide = id && chart.get(id);
  if (!nuclide) return;
  event.preventDefault();
  select(nuclide);
});
addEventListener('hashchange', () => {
  // Back or forward in the browser: the tour's card would no longer fit.
  const nuclide = asked();
  if (!nuclide) return;
  guide.end();
  select(nuclide);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', showAll);
matchMedia('(prefers-contrast: more)').addEventListener('change', showAll);
new ResizeObserver(() => redraw()).observe(map);
let width = 0;
new ResizeObserver(() => {
  if (strip.clientWidth === width) return;
  width = strip.clientWidth;
  showStrip();
}).observe(strip);

showMode();
// So that there is something to go back to.
if (isOpening || !asked()) window.history.replaceState(isOpening ? 'opening' : null, '', `#${selected.id}`);
explainOnHover();
showAll();
if (hasIntro) {
  play();
  isIntro = true;
}
if (members) moveTo(closeTo(framed()));
void document.fonts.ready.then(() => redraw());
