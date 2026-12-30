import '@fontsource-variable/inter-tight';
import '@fontsource-variable/source-sans-3';
import '@guhilling/design/palette.css';
import '@guhilling/design/themes.css';
import '@guhilling/design/layout.css';
import './style.css';
import { elementCard, nuclideCard, pictureOf } from './text/card.ts';
import { AREAS, GROUPS, membersOf, remarkOn, type Area } from './content/areas.ts';
import { ELEMENTS } from './content/elements.ts';
import { TEXTS } from './content/texts.ts';
import { TOURS, type Tour } from './content/tours.ts';
import file from './data/nuclides.json';
import { Chart } from './model/chart.ts';
import { markedBy } from './model/tour.ts';
import { daughterOf, familyOf, type Family } from './model/decay.ts';
import { formatShare, lifeOf, signOf } from './model/format.ts';
import { History, LAST_YEAR } from './model/history.ts';
import type { NuclideFile } from './model/load.ts';
import type { Nuclide } from './model/nuclide.ts';
import { Properties, PROPERTIES, type Property } from './model/properties.ts';
import { find as findNuclide, mainNuclide } from './model/search.ts';
import { Keys, type Command } from './model/vi.ts';
import { isFirstVisit, nextScheme, isNerd, load, OPTIONS, readSettings, readStored, save, saveMode, type Settings } from './settings.ts';
import { AsciiScene } from './view/ascii-scene.ts';
import { about, footer } from './view/about.ts';
import { drawAmounts } from './view/amounts-chart.ts';
import { ChartScene } from './view/chart-scene.ts';
import { drawMark, greyOf, colourOf, inkOn, mix, partsOf, readColours, type Band, type Colours } from './view/colours.ts';
import { describe } from './view/details.ts';
import { find, h, rebuild } from './view/dom.ts';
import { Guide } from './view/guide.ts';
import { icon } from './view/icons.ts';
import { signAt } from './view/explain.ts';
import { drawGlow, drawHint, drawLabels, drawOverlay, drawRoute, goalsOf, type Focus } from './view/overlay.ts';
import { legend } from './view/legend.ts';
import { helpPanel, settingsPanel, toursPanel } from './view/panels.ts';
import { Clicker, Player } from './view/player.ts';
import { explainOnHover } from './view/tips.ts';
import { picker } from './view/picker.ts';
import { besides, finder, isotopes, isotopesOf, steps, swipeOf, tabs, type Page, type Touched } from './view/phone.ts';
import { articleOf, preview } from './view/preview.ts';
import { PlotScene, TURNED } from './view/plot-scene.ts';
import { BEHIND, FAINT, START, type Arrow, type Camera, type Look, type Scene } from './view/scene.ts';
import { drawChain } from './view/strip.ts';
import { TableScene, type Box } from './view/table-scene.ts';
import { wikipedia, withTerms } from './view/terms.ts';
import { Timeline } from './view/timeline.ts';

const chart = new Chart(file as unknown as NuclideFile);
const root = document.documentElement;
const flatScene = new ChartScene(chart);
const tableScene = new TableScene(chart);
const plotScene = new PlotScene(chart, new Properties(chart));
const asciiScene = new AsciiScene(chart, { table: tableScene, flat: flatScene, plot: plotScene });
const clicker = new Clicker();
const tips = explainOnHover();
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
/** What the browser keeps of each step, to go back to. */
interface Entry {
  isOpening: boolean;
  /** On a phone. */
  page: Page;
  scrolled: number;
}
/** The four long decay series: uranium-radium, uranium-actinium, thorium and neptunium. */
const SERIES = ['U-238', 'U-235', 'Th-232', 'Np-237'];
/** A visit that no link leads to a nuclide starts with one of them; a reload counts as such a visit too. */
const entry = (): Partial<Entry> => window.history.state ?? {};
const isOpening = !area && !asked() || Boolean(entry().isOpening);
const hasIntro = isOpening && settings.intro && !settings.ascii && !calm.matches;
/** Who comes for the first time is shown what the two charts are for, instead of a series. */
let isWelcome = hasIntro && !nerd && isFirstVisit(readStored(), location.search);
let selected = (isOpening ? undefined : asked()) ?? (area && chart.get(area.start)) ?? chart.get(hasIntro ? SERIES[Math.floor(Math.random() * SERIES.length)]! : 'U-238')!;
let hovered: Nuclide | null = null;
/** The nuclide the pointer has rested on. */
let settled: Nuclide | null = null;
let family: Family | null = null;
let player: Player | null = null;
/** The series played at the start gives the map back by itself. */
let isIntro = false;
let history = new History(chart.ground, elementYears, settings.history);
const isTilted = () => !settings.ascii && isDeep();
const isDeep = () => settings.view === 'space' || (settings.view === 'plot' && settings.bars);
/** Where the camera of a view begins; the plot is seen more from the side, so that the bars have room. */
const home = (): Camera => ({ ...START, ...(settings.view === 'plot' ? TURNED : {}), tilt: isTilted() ? 1 : 0 });
let camera: Camera = home();
/** Where the camera was before it moved closer to a chain. */
let away: Camera | null = null;
/** Of the page; the map has its own when it is a dark stage. */
let pageColours: Colours;
let look: Look;
let basin: Set<Nuclide> | null = null;

const texts = () => TEXTS[settings.lang];
const scene = (): Scene => settings.ascii ? asciiScene : ({ table: tableScene, flat: flatScene, space: flatScene, plot: plotScene })[settings.view];
const focused = () => (player ? selected : (settled ?? selected));

/** The finest ways are left out of the drawing; the list of decays names them all. */
const LEAST = 1e-3;
const focusCache = new Map<Nuclide, Focus>();
/** The chain of a nuclide, or for one that does not decay the ways that lead to it. */
function focusOn(nuclide: Nuclide): Focus {
  let focus = focusCache.get(nuclide);
  if (!focus) {
    const flow = chart.flow(nuclide, LEAST);
    const isInto = !flow.edges.length;
    // The neutron has no place in the periodic table that a line could start from.
    focus = { nuclide, flow: isInto ? chart.waysTo(nuclide, ({ z }) => z > 0 || settings.view !== 'table') : flow, isInto };
    focusCache.set(nuclide, focus);
  }
  // Where reactions lead to a nuclide, the decays that do so too would only mislead.
  if (focus.isInto && area?.route) return { nuclide, flow: { nuclides: [nuclide], edges: [], reached: new Map([[nuclide, 1]]) }, isInto: true };
  return focus;
}

/** The same, except that a tour along the arrows is not about where else its nuclides go. */
function shownFocus(nuclide: Nuclide): Focus {
  // Among bars, too.
  const isAlone = way || isMarkOnly || isBeside() ? nuclide === wayStart : settings.view === 'plot' && settings.bars;
  return !player && isAlone ? { nuclide, flow: { nuclides: [nuclide], edges: [], reached: new Map([[nuclide, 1]]) }, isInto: false } : focusOn(nuclide);
}

/** A tour that stops at a nuclide that does not decay is not about the decays that lead to it. */
const isBeside = () => guide.isOpen && selected === wayStart && focusOn(selected).isInto;

let minor: { selected: Nuclide; members: Set<Nuclide>; found: Set<Nuclide> } | null = null;
/** What belongs to the chain of the chosen nuclide, but not to the area. */
function isMinor(nuclide: Nuclide): boolean {
  if (!members) return false;
  if (minor?.selected !== selected || minor.members !== members) {
    const found = new Set(focusOn(selected).flow.nuclides.map(({ z, n }) => chart.at(z, n)[0]!).filter((x) => !members!.has(x)));
    minor = { selected, members, found };
  }
  return minor.found.has(nuclide);
}

/** The arrows of the area that a tour is about at the moment, in their order; `null` without a tour. */
let way: string[] | null = null;
/** The nuclide it chose; visitors may go on to others. */
let wayStart: Nuclide | null = null;
let wayBegin = 0;
/** What the tour highlights: everything else is weaker meanwhile. */
let spot: Set<Nuclide> | null = null;
let marks: string[] = [];
/** The tour is about what it highlights, and not yet about the chain of its nuclide. */
let isMarkOnly = false;
/** Where the tour wants the camera: that depends on the size of the map. */
let aim: (() => Partial<Camera>) | null = null;
const EACH = 700;
const isDrawingWay = () => way !== null && way.length > 0 && !calm.matches && performance.now() - wayBegin < way.length * EACH;
function arrows(): Arrow[] {
  if (!area?.route || !isPresent() || player) return [];
  return area.route.steps.map(([from, to, kind]) => {
    const at = way?.indexOf(`${from}>${to}`) ?? 0;
    const passed = calm.matches ? 1 : (performance.now() - wayBegin) / EACH - at;
    return { from: chart.get(from)!, to: chart.get(to)!, isDecay: kind === 'decay', isAside: at < 0, done: way && at >= 0 ? Math.max(0, Math.min(1, passed)) : 1 };
  });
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
  const stage = settings.ascii || (settings.view === 'space' && settings.stage);
  map.classList.toggle('stage', stage && !settings.ascii);
  document.body.classList.toggle('ascii', settings.ascii);
  map.classList.toggle('table', settings.view === 'table');
  pageColours = readColours(settings, false);
  const colours = stage ? readColours(settings, true) : pageColours;
  const fills = new Map<Nuclide, string>();
  const bands = new Map<Nuclide, Band[] | null>();
  const isAhead = (nuclide: Nuclide) => nuclide.year !== null && !history.isKnown(nuclide, timeline.year);
  const isOutside = (nuclide: Nuclide) => members !== null && !members.has(nuclide);
  const isDim = (nuclide: Nuclide) =>
    isAhead(nuclide) ||
    (isOutside(nuclide) && !isMinor(nuclide)) ||
    (family !== null && !familiesOf(nuclide).has(family)) ||
    (basin !== null && !basin.has(nuclide)) ||
    // In 3D, whatever is weaker lies flat, and the landscape would be gone.
    (spot !== null && settings.view !== 'space' && !spot.has(nuclide) && !(nuclide.z === selected.z && nuclide.n === selected.n));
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
    if (isOutside(nuclide) && !isMinor(nuclide)) return grey(result);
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
    isMinor,
    hasBar: (nuclide) => (members ? members.has(nuclide) : nuclide.z === selected.z),
    isMarked: (nuclide) => hasRims() && !isDim(nuclide) && !isOutside(nuclide),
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
  if (isDrawingWay()) redraw('over');
  tableScene.hasNeutron = selected.z === 0;
  plotScene.top = axes.offsetHeight;
  if (settings.ascii) prepareAscii();
  // On a phone, the map may be on another page.
  if (!map.clientWidth || !map.clientHeight) {
    dirty = { base: true, over: Boolean(player?.running) };
    return;
  }
  if (dirty.base) {
    scene().layout(map.clientWidth, map.clientHeight, camera, look);
    const g = context(base);
    if (isPresent() && !settings.ascii) {
      const focus = shownFocus(selected);
      for (const goal of goalsOf(focus)) drawGlow(g, scene(), goal, look.colours.goal);
      drawGlow(g, scene(), selected, look.colours.chosen);
    }
    scene().draw(g, look);
    showMissing();
  }
  if (dirty.over && settings.ascii) {
    const g = context(over);
    if (hovered && hovered !== selected) drawHint(g, scene(), hovered, look);
  } else if (dirty.over) {
    const g = context(over);
    const focus = shownFocus(focused());
    const goals = isPresent() ? goalsOf(focus) : [];
    if (settings.view === 'table' && isPresent()) {
      for (const z of new Set([focus.nuclide, ...focus.flow.nuclides].map((x) => x.z))) tableScene.outline(g, z, look.colours.accent, 3.5);
      for (const { z } of goals) tableScene.outline(g, z, look.colours.goal, 4);
      tableScene.outline(g, selected.z, look.colours.chosen, 4);
      for (const z of new Set([...(spot ?? [])].filter(({ symbol }) => marks.includes(symbol)).map((x) => x.z))) tableScene.outline(g, z, look.colours.text, 4);
    }
    for (const goal of goals) drawMark(g, look.colours, scene().corners(goal), scene().unit, look.colours.goal);
    if (isPresent()) drawMark(g, look.colours, scene().corners(selected), scene().unit, look.colours.chosen);
    // A whole element has its frame, and all stable nuclides stand out by their colour.
    for (const nuclide of spot ?? []) if (nuclide !== selected && marks.includes(nuclide.id)) drawMark(g, look.colours, scene().corners(nuclide), scene().unit);
    drawRoute(g, scene(), arrows(), look);
    // While the past is shown, the last choice would only be in the way.
    if (isMarkOnly && !player && !settled && selected === wayStart) {
      // From this size on, each tile has its name.
      if (scene().unit <= 20) drawLabels(g, scene(), [...new Set([selected, ...(spot ?? [])])].filter(({ id }) => id === selected.id || marks.includes(id)).map((nuclide) => ({ nuclide, text: nuclide.id, strong: true })), look);
    } else if (settled || isPresent()) drawOverlay(g, scene(), focus, look, player, selected);
    if (hovered && (settings.view === 'plot' || (hovered !== settled && (hovered !== selected || !isPresent())))) drawHint(g, scene(), hovered, look);
  }
  dirty = { base: false, over: Boolean(player?.running) || isDrawingWay() };
  updateLegend();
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
    h('div', { class: 'nav', role: 'group', 'aria-label': label }, Object.entries(options).filter(([value]) => value !== 'plot' || nerd || settings.view === 'plot').map(([value, name]) => h('button', { 'data-value': value, 'aria-pressed': String(settings[key] === value), ...told(t.tips[value as Settings['view']]), onclick: () => change({ [key]: value }) }, name)));
  const search = h('input', { type: 'search', class: 'search', id: 'search', placeholder: t.search, 'aria-label': t.searchLabel, list: 'names', autocomplete: 'off', ...told(t.tips.search) });
  search.addEventListener('change', () => {
    const query = search.value.trim();
    if (!query) return;
    const found = findNuclide(chart, query, [names.de, names.en]);
    search.setCustomValidity(found ? '' : t.notFound(query));
    if (!found) search.reportValidity();
    else {
      search.value = '';
      leaveTour();
      turnTo('nuclide', () => select(found));
    }
  });
  search.addEventListener('input', () => search.setCustomValidity(''));
  // Who came by "/" goes on with the keys.
  search.addEventListener('keydown', ({ key }) => key === 'Escape' && hasVi() && over.focus({ preventScroll: true }));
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
      h('button', { class: 'quiet', id: 'tours', ...told(t.tips.tours), onclick: () => openPanel('tours') }, t.tours),
      h('button', { class: 'quiet', id: 'nerd', 'aria-pressed': String(nerd), ...told(nerd ? t.tips.nerdOff : t.tips.nerd), onclick: () => setMode(!nerd) }, t.nerdMode),
      button('help', t.helpLabel, () => openPanel('help'), t.tips.help),
      button('about', t.about.title, openAbout, t.about.tip),
      button(settings.scheme, t.schemes[settings.scheme], () => change({ scheme: nextScheme(settings.scheme, matchMedia('(prefers-color-scheme: dark)').matches) }), t.tips.scheme),
      h('button', { class: 'quiet', lang: settings.lang === 'de' ? 'en' : 'de', ...told(t.tips.language), onclick: () => change({ lang: settings.lang === 'de' ? 'en' : 'de' }) }, t.otherLang),
    ),
  ]);
  find('#skip').textContent = t.skip;
  find('#title').textContent = t.title;
  find('#imprint').textContent = t.imprint;
  find('#privacy').textContent = t.privacy;
  over.setAttribute('aria-label', t.mapLabel);
  const credits = find('#credits');
  credits.hidden = !settings.footer;
  rebuild(credits, footer(t, openAbout, () => {
    change({ footer: false });
    // The way back is there.
    find(`#top [aria-label="${texts().about.title}"]`).focus({ preventScroll: true });
  }));
  rebuild(find('#zoom'), [
    ...(nerd || settings.ascii ? [h('button', { class: 'icon', id: 'ascii', 'aria-pressed': String(settings.ascii), 'aria-label': t.ascii.button, 'data-tip': t.ascii.tip, 'aria-description': t.ascii.tip, onclick: () => change({ ascii: !settings.ascii }) }, icon('terminal'))] : []),
    button('plus', t.zoomIn, () => zoom(1.6)),
    button('minus', t.zoomOut, () => zoom(1 / 1.6)),
    button('all', t.zoomReset, () => moveTo(home())),
  ]);
}

const axes = find('#axes');
/** Examples for the plot, each worth a look. */
const PRESETS: Record<string, [x: Property, y: Property]> = { binding: ['a', 'binding'], shells: ['n', 's2n'], alpha: ['qa', 'life'], beta: ['qb', 'life'] };

/** What the plot shows, to choose from, above it. */
function showAxes(): void {
  axes.hidden = settings.view !== 'plot';
  if (axes.hidden) return axes.replaceChildren();
  const { plot: t } = texts();
  const preset = Object.keys(PRESETS).find((key) => PRESETS[key]![0] === settings.plotX && PRESETS[key]![1] === settings.plotY) ?? '';
  const names = PROPERTIES.map((x): [string, string] => [x, t.properties[x]]);
  const choice = (key: 'plotX' | 'plotY' | 'plotFront' | 'plotBack', label: string, options = names) =>
    h('div', { class: 'choice' }, h('span', { 'aria-hidden': 'true' }, `${label}:`), picker({ id: key, label, tip: '', value: settings[key], groups: [{ options }], onpick: (value) => change({ [key]: value }) }));
  const switchBars = h('input', { type: 'checkbox', role: 'switch', class: 'switch', id: 'bars', checked: settings.bars, onchange: () => change({ bars: !settings.bars }) });
  rebuild(axes, [
    h('div', { class: 'choice' }, h('span', { 'aria-hidden': 'true' }, `${t.presets}:`), picker({
      id: 'preset', label: t.presets, tip: '', value: preset,
      groups: [{ options: [...(preset ? [] : [['', t.own] as [string, string]]), ...Object.entries(t.names)] }],
      onpick: (value) => PRESETS[value] && change({ plotX: PRESETS[value][0], plotY: PRESETS[value][1] }),
    })),
    choice('plotX', t.x),
    choice('plotY', t.y),
    // In characters, the plot is always flat.
    ...(settings.ascii ? [] : [h('label', { 'data-tip': t.barsTip, 'aria-description': t.barsTip }, switchBars, t.bars)]),
    ...(settings.bars && !settings.ascii ? [choice('plotFront', t.front), choice('plotBack', t.back, [['none', t.none], ...names])] : []),
    ...(t.notes[preset] && (!settings.bars || settings.ascii) ? [h('p', {}, t.notes[preset]!)] : []),
    h('p', { id: 'missing' }),
  ]);
}

/** The chosen nuclide may have no place in the plot; that is said rather than left to be wondered about. */
function showMissing(): void {
  const line = document.querySelector('#missing');
  if (line) line.textContent = plotScene.has(selected) ? '' : texts().plot.unknown(selected.id);
}

const legendBox = find('#legend');
const isNarrow = matchMedia('(max-width: 62rem)');
/** Shown by hand, even where it covers something. */
let isLegendAsked = false;
/** Its place on the map, which it keeps while hidden. */
let legendPlace: Box = [0, 0, 0, 0];

function showLegend(): void {
  const t = texts();
  const reaction = area?.route?.reaction[settings.lang].replace(/ \(.*/, '') ?? null;
  legendBox.setAttribute('aria-label', t.legend.title);
  rebuild(legendBox, legend(t, { settings, colours: pageColours, family, reaction, hasArea: area !== null }, { filter: filterBy, close: toggleLegend }));
  legendBox.hidden = false;
  legendPlace = [legendBox.offsetLeft, legendBox.offsetTop, legendBox.offsetWidth, legendBox.offsetHeight];
  rebuild(find('#key'), [h('button', { class: 'quiet', id: 'show-legend', 'data-tip': t.legend.tip, 'aria-description': t.legend.tip, onclick: toggleLegend }, t.legend.title)]);
  updateLegend();
}

/** Closer to the map, on a small screen or beside cards, it would cover what is looked at. */
const isLegendInWay = () =>
  settings.ascii || settings.view === 'plot' || isNarrow.matches || find('#cards').childElementCount > 0 || (heading ?? camera).zoom > 1.15 || (settings.view === 'table' && tableScene.isUnder(legendPlace));

function updateLegend(): void {
  const isInWay = isLegendInWay();
  if (!isInWay) isLegendAsked = false;
  legendBox.hidden = !(isLegendAsked || (settings.legend && !isInWay));
  document.querySelector('#show-legend')?.setAttribute('aria-pressed', String(!legendBox.hidden));
}

function toggleLegend(): void {
  const isOpen = !legendBox.hidden;
  // Where it hides by itself, it is asked for just this once.
  if (isLegendInWay()) isLegendAsked = !isOpen;
  else {
    settings = { ...settings, legend: !isOpen };
    save(settings, nerd);
  }
  updateLegend();
  if (isOpen) find('#show-legend').focus({ preventScroll: true });
  else if (isNarrow.matches) {
    // The map may be far above its button there.
    legendBox.scrollIntoView({ block: 'center' });
    legendBox.querySelector('button')!.focus({ preventScroll: true });
  }
}

function filterBy(next: Family | null): void {
  family = next;
  showLegend();
  redraw();
}

/** What the button beside the half-life plays: the decay, or for a stable nuclide the ways to it. */
function playable(nuclide: Nuclide): { label: string; tip: string; action: () => void } | null {
  const { flow, isInto } = focusOn(nuclide);
  const t = texts();
  return flow.edges.length ? { label: isInto ? t.origin : t.decay, tip: isInto ? t.tips.playWays : t.tips.play, action: toggle } : null;
}

function showDetails(): void {
  rebuild(details, describe(focused(), chart, texts(), settings.lang, pageColours, playable(focused()), settings.previews && isPinned, nerd));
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
  const tour = TOURS.find((x) => x.area === area!.id);
  const seen = new Set<never>();
  rebuild(find('#area'), [
    h('div', {}, h('h2', {}, area.title[lang]), h('p', {}, withTerms(area.text[lang], lang, seen), ' ', h('a', { href: wikipedia(area.article[lang], lang), target: '_blank', rel: 'noreferrer' }, 'Wikipedia')),
      area.route && h('p', { class: 'route' }, h('b', {}, '→'), ` ${area.route.reaction[lang]} · `, h('b', { class: 'falls' }, '→'), ` ${t.routeDecay}`,
        tour && h('button', { class: 'quiet way', 'data-tip': t.tips.way, 'aria-description': t.tips.way, onclick: () => startTour(tour) }, icon('play'), t.showWay))),
    h(
      'div',
      {},
      area.items && h('ul', { class: 'chips' }, area.items.map(([id, de, en]) => h('li', {}, h('a', { href: `#${id}`, title: lang === 'de' ? de : en, 'aria-current': remark?.[0] === id && 'true' }, id)))),
      area.items && h('p', { class: 'remark' }, remark ? [h('b', {}, remark[0]), ': ', ...withTerms(lang === 'de' ? remark[1] : remark[2], lang, seen)] : '\u00a0'),
    ),
    h('button', { class: 'icon', 'aria-label': t.areasAll, title: t.areasAll, onclick: () => explore('') }, icon('close')),
  ]);
}

/** What the camera has to show of the area, with the chain through it: predicted nuclides only while they are drawn. */
const framed = () => [...members!, ...chart.ground.filter(isMinor)].filter((x) => x.year !== null || settings.predicted);

/** Highlights an area and moves closer to it; an empty name ends that. */
function explore(id: string): void {
  guide.end();
  if (timeline.year < LAST_YEAR || timeline.isPlaying) timeline.stop();
  stop();
  area = AREAS.find((x) => x.id === id) ?? null;
  members = area && new Set(membersOf(area, chart));
  if (area) select(chart.get(area.start)!);
  showAll();
  moveTo(begin());
}

/** Where to look first: at the area, if there is one. In characters, more than a part of the chart would be too small to read. */
const begin = (): Partial<Camera> => ({ ...home(), ...(settings.ascii && settings.view === 'flat' ? closeTo([selected]) : members ? closeTo(framed()) : {}) });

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
  glance.hidden = settings.ascii || !settled || isPinned || Boolean(player) || !settings.previews;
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

/** The same as in style.css; the second is a phone held sideways. */
const isPhone = matchMedia('(max-width: 40rem), (orientation: landscape) and (max-width: 60rem) and (max-height: 30rem) and (pointer: coarse)');
let page: Page = entry().page ?? (area || isWelcome ? 'map' : 'nuclide');
/** What is chosen now belongs to a step in the browser that is there already. */
let isSameStep = false;

/** A new step in the browser, or the present one with another address. */
function record(isNew: boolean, id = selected.id): void {
  const { history } = window;
  if (isNew) {
    history.replaceState({ ...entry(), scrolled: scrollY }, '');
    history.pushState({ page }, '', `#${id}`);
  } else history.replaceState({ page }, '', `#${id}`);
}

/** A phone shows the nuclide, the map or what there is to explore; wide windows show all but the last at once. */
function openPage(next: Page): void {
  if (!isPhone.matches || page === next) return;
  page = next;
  record(true);
  showPhone();
  scrollTo(0, 0);
  approach();
}

/** In 2D and 3D, all nuclides at once are too small for a finger. */
function approach(): void {
  if (!isPhone.matches || page !== 'map' || (heading ?? camera).zoom > 1) return;
  if (members) moveTo(closeTo(framed()));
  else if (settings.view === 'flat' || settings.view === 'space') moveTo(closeTo(focusOn(selected).flow.nuclides));
}

/** On a phone, a tour's card is out of sight on the page of a nuclide, and would no longer fit another one. */
function leaveTour(): void {
  if (isPhone.matches) guide.end();
}

/** Opens a page for something: one step in the browser, not two. */
function turnTo(next: Page, action: () => void): void {
  const before = page;
  openPage(next);
  isSameStep = page !== before;
  action();
  isSameStep = false;
}

/** Beside a finger, there is no room for cards on the map, and in a narrow window none for those of a tour. */
function placeCards(): void {
  const cards = find('#cards');
  const isBelow = isPhone.matches || (isNarrow.matches && guide.isOpen);
  if (isBelow !== (cards.parentElement !== map)) isBelow ? map.after(cards) : find('#zoom').after(cards);
  cards.classList.toggle('below', isBelow && !isPhone.matches);
}

function showPhone(): void {
  document.body.dataset.page = page;
  placeCards();
  // Each step has its own place on the page, and with another page only the site can bring it back.
  window.history.scrollRestoration = isPhone.matches ? 'manual' : 'auto';
  if (!isPhone.matches) return;
  const t = texts();
  find('#tabs').setAttribute('aria-label', t.phone.tabs);
  rebuild(find('#tabs'), tabs(page, t, openPage));
  const row = find('#isotopes');
  row.setAttribute('aria-label', t.phone.isotopes);
  rebuild(row, isotopes(selected, chart, pageLook()));
  const current = row.querySelector<HTMLElement>('[aria-current]');
  if (current) row.scrollLeft = current.offsetLeft - row.clientWidth / 2 + current.offsetWidth / 2;
  find('#peek').replaceChildren(
    h('div', {}, h('b', {}, selected.id), h('small', {}, lifeOf(selected, settings.lang))),
    h('button', { class: 'quiet', onclick: toggleLegend }, t.legend.title),
    h('button', { class: 'main', onclick: () => openPage('nuclide') }, t.phone.open),
  );
  if (page === 'find') {
    find('#finder').replaceChildren(
      ...finder(t, settings.lang, area, {
        start: (tour) => turnTo('map', () => startTour(tour)),
        explore: (id) => turnTo('map', () => explore(id)),
        leaveNerd: nerd ? () => setMode(false) : null,
      }),
    );
  }
}
isPhone.addEventListener('change', () => {
  // What was close on the one map is out of sight on the other.
  [heading, away, camera] = [null, null, home()];
  showAll();
  if (members) moveTo(closeTo(framed()));
  else approach();
});

let touched: Touched | null = null;
const main = find('main');
const touchOf = ({ changedTouches: [touch], timeStamp }: TouchEvent): Touched => ({ x: touch!.clientX, y: touch!.clientY, time: timeStamp });
main.addEventListener('touchstart', (event) => {
  isFollowing = false;
  const isFree = isPhone.matches && page === 'nuclide' && event.touches.length === 1 && !(event.target as Element).closest('#isotopes');
  touched = isFree ? touchOf(event) : null;
}, { passive: true });
main.addEventListener('touchend', (event) => {
  const by = touched ? swipeOf(touched, touchOf(event), innerWidth) : 0;
  touched = null;
  const next = by && besides(selected, by, chart);
  // As with the arrow keys, not every isotope on the way is worth a step back.
  if (!next) return;
  leaveTour();
  isSameStep = true;
  select(next);
  isSameStep = false;
}, { passive: true });
main.addEventListener('touchcancel', () => (touched = null));

/** Whether the page of a phone moves along with the decay, until a finger moves it. */
let isFollowing = false;
let followed: Element | null = null;
function follow(): void {
  const here = strip.querySelector('.steps .here');
  if (!isFollowing || page !== 'nuclide' || here === followed) return;
  followed = here;
  here?.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
}

let late = 0;
/** While someone walks through the nuclides, the chain below only follows where they stay; until then the last one is grey. */
function showStripLater(): void {
  strip.classList.add('stale');
  strip.setAttribute('aria-busy', 'true');
  clearTimeout(late);
  late = window.setTimeout(showStrip, 2000);
}

/** What the chain may have of the page's height, so that nothing scrolls: the map gives way down to 40 percent. */
function roomForChain(): number {
  const { clientHeight } = find('main');
  return Math.max(80, clientHeight - find('#area').offsetHeight - Math.max(220, 0.4 * clientHeight) - 60);
}

function showStrip(): void {
  clearTimeout(late);
  // Hidden there; the description has the chain.
  if (settings.ascii && !isPhone.matches) return;
  strip.classList.remove('stale');
  strip.removeAttribute('aria-busy');
  const t = texts();
  const { flow, isInto } = focusOn(selected);
  const chain = settings.strip === 'chain' || isInto;
  const hasLines = flow.edges.length > 0 && !isBeside();
  const title = isInto ? (hasLines ? t.waysTo(selected.id) : t.noDecay(selected.id)) : selected.id;
  const about = { chain: t.chainOf(selected.id), amounts: t.amountsOf(selected.id) };
  const width = strip.clientWidth - 40;
  // A narrow page scrolls as a whole; there the chain stays large enough to read.
  const [height, least] = isNarrow.matches ? [Infinity, 0.6] : [roomForChain(), 0];
  rebuild(strip, [
    h(
      'div',
      { class: 'head' },
      h('h2', {}, title),
      // Always there, so that nothing moves; what does not decay has no amounts to show.
      h('div', { class: 'nav', role: 'group', 'aria-label': t.stripLabel }, OPTIONS.strip.map((value) => h('button', { 'aria-pressed': String(chain === (value === 'chain')), disabled: isInto && value === 'amounts', 'data-tip': isInto ? null : about[value], 'aria-description': isInto ? null : about[value], onclick: () => change({ strip: value }) }, t.strips[value]))),
      h('output', { id: 'now' }),
    ),
    ...(hasLines ? [chain && isPhone.matches ? steps(flow, pageLook(), t, settings.lang) : chain ? drawChain(chart, flow, pageLook(), t, settings.lang, [width, height], least, isInto) : drawAmounts(chart, selected, t, settings.lang, width)] : []),
  ]);
  showPlayer();
}

/** The one button that plays and pauses, beside the half-life. */
function showPlay(): void {
  const button = details.querySelector<HTMLElement>('#play');
  if (!button) return;
  const { isInto } = focusOn(focused());
  const [name, label] = player?.running ? ['pause', texts().pause] : ['play', isInto ? texts().playWays : texts().play];
  if (button.dataset.icon === name) return;
  button.dataset.icon = name;
  button.setAttribute('aria-label', label);
  button.querySelector('.round')!.replaceChildren(icon(name));
}

/** Where the decay is: in the chain, and in words beside its title. */
function showPlayer(): void {
  showPlay();
  if (!strip.childElementCount) return;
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
  for (const node of strip.querySelectorAll<HTMLElement | SVGElement>('a[data-id]')) {
    const nuclide = chart.get(node.dataset.id!)!;
    node.classList.toggle('here', !swarming && nuclide === current);
    node.classList.toggle('waiting', !swarming && (player.schedule.arrivals.get(nuclide) ?? 0) > player.time);
  }
  follow();
}

type PanelName = 'settings' | 'help' | 'tours';
let panel: PanelName | null = null;
let opener: HTMLElement | null = null;
const panelBox = h('dialog', { class: 'panel', id: 'panel' });
document.body.append(panelBox);
panelBox.addEventListener('close', () => {
  panel = null;
  // This comes a moment later; whoever has gone on to something else, such as the line of vi, stays there.
  const { activeElement } = document;
  if (!activeElement || activeElement === document.body || panelBox.contains(activeElement)) opener?.focus();
});
const aboutBox = h('dialog', { class: 'panel about', id: 'about-box', 'aria-labelledby': 'about-title' });
// A press beside the window closes it; one that begins inside, such as to select text, does not.
aboutBox.addEventListener('pointerdown', ({ clientX: x, clientY: y }) => {
  const { left, right, top, bottom } = aboutBox.getBoundingClientRect();
  if (x < left || x > right || y < top || y > bottom) aboutBox.close();
});
document.body.append(aboutBox);
function openAbout(): void {
  const close = () => aboutBox.close();
  const show = () => {
    change({ footer: true });
    close();
    find('#credits button').focus({ preventScroll: true });
  };
  panelBox.close();
  aboutBox.replaceChildren(...about(texts(), close, settings.footer ? null : show));
  aboutBox.showModal();
}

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
    help: () => helpPanel(texts(), close, hasVi()),
    settings: () => settingsPanel(settings, texts(), change, reset, close),
    tours: () => toursPanel(texts(), settings.lang, (tour) => { close(); startTour(tour); }, close),
  };
  panelBox.replaceChildren(...contents[panel]());
}

function startTour(tour: Tour): void {
  explore(tour.area ?? '');
  guide.start(tour);
}

/** The visitor's own settings while a tour uses others, and those. */
let beforeTour: Settings | null = null;
let duringTour: Partial<Settings> = {};
const guide = new Guide(find('#cards'), {
  texts,
  lang: () => settings.lang,
  show({ id, settings: asked, mark, way: arrowsOf, whole, point, hasPlayed }, isNew, plays) {
    if (timeline.year < LAST_YEAR || timeline.isPlaying) timeline.stop();
    beforeTour ??= settings;
    // Each stop starts from the visitor's own view, whatever the one before has changed.
    const { view, colour } = beforeTour;
    duringTour = { view, colour, strip: 'chain', ascii: false, ...asked };
    marks = mark ?? [];
    // An isomer is on the tile of its ground state.
    spot = marks.length ? new Set(markedBy(marks, chart).flatMap((x) => [x, chart.at(x.z, x.n)[0]!])) : null;
    isMarkOnly = spot !== null && !hasPlayed;
    if (point) document.body.dataset.point = point;
    else delete document.body.dataset.point;
    // A decay goes on while the text only adds to it.
    if (isNew) stop();
    wayStart = chart.get(id)!;
    placeCards();
    change(duringTour, false);
    // On a phone a whole tour is one step, so that Back leads to where it was chosen.
    const isStep = isSameStep;
    isSameStep ||= isPhone.matches;
    if (selected !== wayStart) select(wayStart);
    isSameStep = isStep;
    if (isNew) {
      way = area ? (arrowsOf ?? []).map((ends) => ends.join('>')) : null;
      wayBegin = performance.now();
      const target = arrowsOf?.flat().map((id) => chart.get(id)!);
      aim = () => (area ? closeTo(target ?? framed()) : spot && !whole && settings.view === 'flat' ? closeTo([...spot]) : home());
      moveTo(aim());
    }
    if (plays) play();
    redraw();
  },
  onEnd() {
    // What the tour changed goes back; what visitors changed themselves stays.
    const own = Object.entries(duringTour).filter(([key, value]) => settings[key as keyof Settings] === value).map(([key]) => [key, beforeTour![key as keyof Settings]]);
    beforeTour = null;
    way = spot = aim = null;
    placeCards();
    marks = [];
    isMarkOnly = false;
    delete document.body.dataset.point;
    change(Object.fromEntries(own));
    moveTo(members ? closeTo(framed()) : home());
  },
  more: () => (isPhone.matches ? openPage('find') : openPanel('tours')),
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

// ---- In characters ----

const [sheet, terminal] = [find('#sheet'), find('#terminal')];
/** On a phone, the page of a nuclide stays as it is. */
const isTerminal = () => settings.ascii && !(isPhone.matches && page !== 'map');

/** What the scene has to know before it can lay out anything. */
function prepareAscii(): void {
  asciiScene.selected = selected;
  asciiScene.chain = new Set(focusOn(selected).flow.nuclides.map(({ z, n, symbol }) => (settings.view === 'table' ? symbol : `${z},${n}`)));
  [asciiScene.top, asciiScene.bottom] = [axes.offsetHeight, terminal.offsetHeight];
}

/** Who goes through the elements quickly is not shown the isotopes of each. */
const PAUSE = 500;
let opening = 0;
function openLater(): void {
  if (asciiScene.open === selected.z) return;
  asciiScene.open = null;
  clearTimeout(opening);
  opening = window.setTimeout(() => {
    asciiScene.open = selected.z;
    if (settings.ascii) redraw();
  }, PAUSE);
}

/** The chart moves along when the chosen nuclide comes near its edge, as text does in an editor. */
function keepInSight(): void {
  const { clientWidth: w, clientHeight: h } = map;
  if (settings.view !== 'flat' || !w) return;
  const now = heading ?? camera;
  prepareAscii();
  asciiScene.layout(w, h, now, look);
  const [x, y] = asciiScene.centre(selected);
  const [left, right, top, bottom] = [w * 0.1, w * 0.9, h * 0.12, h * 0.88 - asciiScene.bottom];
  if (Number.isFinite(x) && (x < left || x > right || y < top || y > bottom)) moveTo({ x: now.x + w / 2 - x, y: now.y + h / 2 - y });
}

/** The line at the bottom: what is chosen, what the signs mean and what the keys do. */
function showTerminal(): void {
  terminal.hidden = !settings.ascii;
  if (terminal.hidden) return terminal.replaceChildren();
  const t = texts();
  const key = (name: string, label: string, action: () => void, id: string) =>
    h('button', { id, onclick: action }, hasVi() && h('kbd', { 'aria-hidden': 'true' }, name), label);
  const signs = settings.colour === 'decay' ? t.ascii.signs.map(([sign, meaning]) => `${sign} ${meaning}`).join('  ') : t.ascii.levels[settings.colour];
  rebuild(terminal, [
    h('p', {}, h('b', {}, selected.id), `  ${lifeOf(selected, settings.lang)}  ${t.protons(selected.z)}, ${t.neutrons(selected.n)}`),
    h('div', {}, key('i', t.ascii.describe, () => void toggleSheet(), 'describe'), key('y', t.ascii.copy, copy, 'copy'), key(':ascii', t.ascii.leave, () => change({ ascii: false }), 'leave')),
    h('p', { class: 'signs' }, signs),
  ]);
  // How high it is depends on the width.
  map.style.setProperty('--terminal', `${terminal.offsetHeight}px`);
}

function closeSheet(): void {
  if (sheet.contains(document.activeElement)) over.focus({ preventScroll: true });
  sheet.hidden = true;
}

/** Text with its addresses as links. */
const linked = (text: string) => text.split(/(https?:\/\/\S+)/).map((part, i) => (i % 2 ? h('a', { href: part, target: '_blank', rel: 'noreferrer' }, part) : part));

/** What there is to say about the chosen nuclide and its element, until the next one is chosen. */
async function toggleSheet(): Promise<void> {
  if (!sheet.hidden) return closeSheet();
  const nuclide = selected;
  // Only those who look at it load the pictures.
  const pictures: Record<string, string[]> = settings.previews ? (await import('./data/ascii.json')).default : {};
  if (nuclide !== selected || !settings.ascii) return;
  const t = texts();
  const { lang } = settings;
  const picture = pictures[pictureOf(nuclide.z) ?? ''];
  const text = [...nuclideCard(nuclide, chart, t, lang), ...elementCard(nuclide.z, t, lang)].join('\n');
  sheet.setAttribute('aria-label', `${t.ascii.describe}: ${nuclide.id}`);
  sheet.replaceChildren(
    h('pre', {}, ...linked(text)),
    ...(picture ? [h('pre', { class: 'picture', role: 'img', 'aria-label': t.ascii.pictureOf(names[lang][nuclide.z]!) }, picture.join('\n'))] : []),
  );
  sheet.hidden = false;
  sheet.scrollTop = 0;
}

function copy(): void {
  const tell = (text: string) => {
    const button = document.querySelector('#copy');
    if (button) button.lastChild!.textContent = text;
    find('#status').textContent = text;
  };
  const { copied, failed } = texts().ascii;
  navigator.clipboard?.writeText(asciiScene.text()).then(() => tell(copied), () => tell(failed)) ?? tell(failed);
}

// ---- What visitors do ----

function change(part: Partial<Settings>, keep = true): void {
  const before = settings;
  settings = { ...settings, ...part };
  // Characters are flat: whoever asks for 3D gets it, and whoever comes from there sees the same chart.
  if (settings.ascii && settings.view === 'space') settings = { ...settings, ...(part.view === 'space' ? { ascii: false } : { view: 'flat' }) };
  if (keep) save(settings, nerd);
  const changed = (...keys: (keyof Settings)[]) => keys.some((key) => before[key] !== settings[key]);
  if (changed('playback')) stop();
  if (changed('history')) history = new History(chart.ground, elementYears, settings.history);
  if (changed('view', 'ascii')) {
    stop();
    closeSheet();
    focusCache.clear();
    forgetPointer();
    // From and to the table there is nothing to turn.
    away = null;
    if (changed('ascii') || settings.ascii || [before.view, settings.view].some((view) => view === 'table' || view === 'plot')) [heading, camera] = [null, home()];
    else moveTo(home());
  } else if (settings.view === 'plot' && changed('plotX', 'plotY', 'bars')) {
    forgetPointer();
    away = null;
    moveTo(home());
  }
  if (changed('colour')) family = null;
  if (changed('lang', 'previews')) {
    timeline.clear();
    guide.render();
  }
  if (changed('lang') && panel) queueMicrotask(showPanel);
  showAll();
  if (changed('view', 'ascii')) {
    if (members || settings.ascii) moveTo(begin());
  }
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

/**
 * Until a nuclide is chosen, the page keeps the title of index.html: search engines run the page as well, and would
 * otherwise list it under the nuclide it happened to start with.
 */
let isChosen = !isOpening;
function showTitle(): void {
  if (isChosen) document.title = `${selected.id} · ${texts().title}`;
}

function showAll(): void {
  root.lang = settings.lang;
  root.dataset.theme = 'hilling';
  if (settings.scheme === 'auto') delete root.dataset.scheme;
  else root.dataset.scheme = settings.scheme;
  showTitle();
  basin = settings.basin ? chart.basin(selected) : null;
  prepare();
  showTop();
  showAxes();
  showTerminal();
  showLegend();
  showDetails();
  showStrip();
  showPlayer();
  timeline.render();
  showPhone();
  redraw();
}

/** `isPassing`: on the way with the arrow keys, where not every tile is worth a step back in the browser. */
/** The address may have asked for an area; after a reload it would be back. */
function forgetArea(): void {
  const asked = new URLSearchParams(location.search);
  if (!asked.has('area')) return;
  asked.delete('area');
  window.history.replaceState(window.history.state, '', location.pathname + (asked.size ? `?${asked}` : '') + location.hash);
}

/** An isomer belongs where its nuclide does. */
const isInArea = ({ z, n }: Nuclide) => [...members!].some((x) => x.z === z && x.n === n);

/** For the "u" of vi. */
const before: Nuclide[] = [];
let isUndoing = false;

function select(nuclide: Nuclide, isPassing = false): void {
  stop();
  if (nuclide !== selected && !isUndoing) before.push(selected);
  if (before.length > 200) before.shift();
  selected = nuclide;
  closeSheet();
  openLater();
  // Who goes elsewhere has done with the area. A tour goes where it likes, and the arrow keys pass over what is between.
  if (area && !isPassing && !guide.isOpen && !isInArea(nuclide)) {
    area = members = null;
    forgetArea();
    showAll();
  }
  forgetPointer();
  if (location.hash.slice(1) !== nuclide.id) record(!isPassing && !isSameStep);
  // The first visit's tour chose it, not the visitor.
  isChosen ||= !isWelcome;
  showTitle();
  find('#status').textContent = `${nuclide.id}, ${lifeOf(nuclide, settings.lang)}`;
  basin = settings.basin ? chart.basin(selected) : null;
  details.scrollTop = 0;
  showDetails();
  if (isPassing) showStripLater();
  else showStrip();
  showPhone();
  showTerminal();
  if (settings.ascii) keepInSight();
  redraw();
}

/** Plays, pauses, goes on; from the start again when a swarm has arrived. */
function toggle(): void {
  if (isTerminal()) return void toggleSheet();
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
  const { flow, isInto } = focusOn(selected);
  if (!flow.edges.length || isTerminal()) return;
  if (strip.classList.contains('stale')) showStrip();
  if (timeline.year < LAST_YEAR) timeline.stop();
  forgetPointer();
  // In a tour, the whole table stays in sight, as the text is about the way through it.
  if (settings.follow && !away && !(guide.isOpen && settings.view === 'table')) {
    away = heading ?? camera;
    moveTo(closeTo(flow.nuclides));
  }
  isFollowing = isPhone.matches && !isIntro;
  followed = null;
  player = new Player(chart, selected, flow, settings.playback === 'swarm' && !isInto);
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
  // On a phone, the map may be on another page.
  if (!w) return {};
  plotScene.top = axes.offsetHeight;
  if (settings.ascii) prepareAscii();
  // All scenes grow around the middle of the map.
  scene().layout(w, h, { ...(heading ?? camera), zoom: 1, x: 0, y: 0 }, look);
  const points = nuclides.map((x) => scene().centre(x)).filter(([x]) => Number.isFinite(x)).map(([x, y]) => [x - w / 2, y - h / 2] as const);
  if (!points.length) return {};
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // In characters, the whole table fits, and nothing gets larger than what is easy to read.
  // A tour's card stands on the left of the map, and nothing it is about should be under it.
  const card = guide.isOpen && settings.view === 'flat' ? map.querySelector<HTMLElement>('.card.tour') : null;
  const covered = card ? card.offsetWidth + 16 : 0;
  const largest = settings.ascii ? (settings.view === 'flat' ? asciiScene.readable : 1) : settings.view === 'table' ? 2.5 : 48 / scene().unit;
  const next = Math.max(1, Math.min(largest, ((w - covered) * 0.62) / (right - left || 1), (h * 0.5) / (bottom - top || 1)));
  return next === 1 ? { zoom: 1, x: 0, y: 0 } : { zoom: next, x: (-(left + right) / 2) * next + covered / 2, y: (-(top + bottom) / 2) * next };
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
  if (!drag || !pointers.has(event.pointerId)) {
    const sign = isPresent() && !settings.ascii && event.pointerType === 'mouse' ? signAt(scene(), shownFocus(focused()), arrows(), area?.route?.reaction[settings.lang] ?? '', texts(), settings.lang, [event.offsetX, event.offsetY]) : null;
    tips.at(sign, event.clientX, event.clientY);
    if (!sign) return hover(visible(scene().hit(event.offsetX, event.offsetY)));
    // The chain the sign belongs to has to stay.
    clearTimeout(resting);
    if (hovered !== settled) redraw('over');
    hovered = settled;
    return;
  }
  tips.at(null, 0, 0);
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
    isTilted() && !event.shiftKey
      ? { ...camera, yaw: drag.camera.yaw + dx / 260, pitch: Math.max(settings.view === 'plot' ? 0 : 0.15, Math.min(1.35, drag.camera.pitch - dy / 260)) }
      : { ...camera, x: drag.camera.x + dx, y: drag.camera.y + dy };
  redraw();
});
const release = (event: PointerEvent) => {
  pointers.delete(event.pointerId);
  over.classList.remove('dragging');
  const clicked = drag && !drag.moved && event.type === 'pointerup';
  drag = null;
  if (!clicked || timeline.skip() || timeline.dismiss()) return;
  const nuclide = visible(scene().hit(event.offsetX, event.offsetY, isPhone.matches && event.pointerType === 'touch'));
  if (nuclide && nuclide === selected && isTerminal()) void toggleSheet();
  else if (nuclide) select(nuclide);
};
over.addEventListener('pointerup', release);
over.addEventListener('pointercancel', release);
over.addEventListener('pointerleave', () => {
  tips.at(null, 0, 0);
  hover(null);
});
// What was under the pointer may have moved away.
for (const type of ['pointerdown', 'wheel']) over.addEventListener(type, () => hover(null), { passive: true });
over.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoom(Math.exp(-event.deltaY * 0.0016), event.offsetX, event.offsetY);
}, { passive: false });
/** Some steps from the chosen nuclide, or as many of them as there are. */
function walk(by: [dx: number, dy: number], count = 1): void {
  let to = selected;
  for (let i = 0; i < count; i++) {
    let next = scene().neighbour(to, ...by);
    while (next && !visible(next)) next = scene().neighbour(next, ...by);
    if (!next) break;
    to = next;
  }
  if (to !== selected) select(to, true);
}
over.addEventListener('keydown', (event) => {
  if (event.defaultPrevented) return;
  // Those are the browser's own: larger text, back, …
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  const arrow = arrows[event.key];
  if (arrow && player && arrow[0]) step(arrow[0]);
  else if (arrow) walk(arrow);
  else if (event.key === 'Enter') toggle();
  else if (event.key === '+') zoom(1.4);
  else if (event.key === '-') zoom(1 / 1.4);
  else if (event.key === '0') moveTo(home());
  else if (!sheet.hidden && /^Page(Up|Down)$/.test(event.key)) sheet.scrollBy({ top: (event.key === 'PageUp' ? -0.8 : 0.8) * sheet.clientHeight });
  else return;
  event.preventDefault();
});

// ---- Keys as in vi, in the nerd mode ----

const viKeys = new Keys();
const hasVi = () => nerd && settings.vi;

function obey(command: Command): void {
  switch (command.does) {
    case 'move':
      if (player && command.by[0]) step(command.by[0]);
      else walk(command.by, command.count);
      break;
    case 'element': {
      const direction = Math.sign(command.by);
      const all = ELEMENTS.map((_, z) => z).filter((z) => z > 0 && (z - selected.z) * direction > 0).map((z) => visible(mainNuclide(chart, z) ?? null)).filter((x) => x !== null);
      if (direction < 0) all.reverse();
      const next = all[Math.abs(command.by) - 1] ?? all.at(-1);
      if (next) select(next, true);
      break;
    }
    case 'isotope': {
      const row = isotopesOf(selected, chart).filter(visible);
      const next = command.count === null ? row.at(command.end === 'first' ? 0 : -1) : visible(mainNuclide(chart, command.count) ?? null);
      if (next) select(next, true);
      break;
    }
    case 'mass': {
      const row = isotopesOf(selected, chart).filter(visible);
      const next = row[Math.max(0, Math.min(row.length - 1, row.findIndex(({ n }) => n === selected.n) + command.by))];
      asciiScene.open = selected.z;
      if (next && next !== selected) select(next, true);
      break;
    }
    case 'describe':
      if (isTerminal()) void toggleSheet();
      break;
    case 'copy':
      if (isTerminal()) copy();
      break;
    case 'undo': {
      const [last] = before.splice(-command.count);
      isUndoing = true;
      if (last) select(last, true);
      isUndoing = false;
      break;
    }
    case 'search':
      find('#search').focus();
      break;
    case 'line':
      openLine();
      break;
    case 'help':
      if (panel !== 'help') openPanel('help');
      document.querySelector('#vi-keys')?.scrollIntoView({ block: 'start' });
  }
}

/** The line that ":" opens at the foot of the map. */
function openLine(): void {
  const t = texts();
  const input = h('input', { type: 'text', 'aria-label': t.lineLabel, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const line = h('form', { class: 'vi-line' }, h('span', { 'aria-hidden': 'true' }, ':'), input);
  const close = () => {
    line.remove();
    over.focus({ preventScroll: true });
  };
  line.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    const found = findNuclide(chart, text, [names.de, names.en]);
    if (text && !found && !['q', 'help', 'ascii'].includes(text)) {
      input.setCustomValidity(t.notFound(text));
      return input.reportValidity();
    }
    close();
    if (text === 'q') setMode(false);
    else if (text === 'ascii') change({ ascii: !settings.ascii });
    else if (text === 'help') obey({ does: 'help' });
    else if (found) {
      leaveTour();
      turnTo('nuclide', () => select(found));
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  line.addEventListener('keydown', (event) => {
    // The page has its own use for these keys.
    event.stopPropagation();
    // As in vi, deleting the colon closes the line as well.
    if (event.key !== 'Escape' && !(event.key === 'Backspace' && !input.value)) return;
    event.preventDefault();
    close();
  });
  line.addEventListener('focusout', ({ relatedTarget }) => relatedTarget && line.remove());
  map.append(line);
  input.focus();
}

// Before all others, so that the zero of "10l" does not move the map.
addEventListener('keydown', (event) => {
  if (!hasVi() || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || aboutBox.open) return;
  if ((event.target as Element).closest?.('input[type=search], input[type=text], select, .menu, dialog')) return;
  // Alone, those are pressed on the way to another key.
  if (['Shift', 'CapsLock'].includes(event.key)) return;
  const command = viKeys.press(event.key, event.timeStamp);
  if (!command) return;
  event.preventDefault();
  if (command !== 'more') obey(command);
}, { capture: true });

let isTabbed = false;
addEventListener('pointerdown', () => (isTabbed = false), { capture: true });
addEventListener('keydown', (event) => (isTabbed ||= event.key === 'Tab'), { capture: true });
/** The space bar plays from anywhere, except where it has a meaning of its own: in text, in panels, and on a control reached by Tab. */
function isForPlaying(event: KeyboardEvent): boolean {
  if (event.key !== ' ' || event.ctrlKey || event.metaKey || event.altKey || panelBox.open || aboutBox.open) return false;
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
  // The window about the site closes by itself.
  if (event.key !== 'Escape' || aboutBox.open) return;
  if (panelBox.open) panelBox.close();
  else if (!sheet.hidden) closeSheet();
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
  if (page === 'nuclide') leaveTour();
  select(nuclide);
  if (isPhone.matches && page === 'nuclide') scrollTo(0, 0);
});
// Back or forward in the browser, or another address.
addEventListener('popstate', () => {
  const nuclide = asked();
  if (!nuclide) return;
  const { page: next = 'nuclide', scrolled = 0 } = entry();
  page = next;
  // The tour's card would no longer fit.
  guide.end();
  select(nuclide);
  if (isPhone.matches) scrollTo(0, scrolled);
  approach();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', showAll);
matchMedia('(prefers-contrast: more)').addEventListener('change', showAll);
new ResizeObserver(() => {
  // The size of the characters depends on it, and with that where everything is; also once the fonts have arrived.
  if (settings.ascii && settings.view === 'flat') moveTo(begin());
  // The card of a tour grows with every thought, and on a phone the map gives way.
  if (aim && player && away) {
    away = { ...away, ...aim() };
    moveTo(closeTo(focusOn(selected).flow.nuclides));
  } else if (aim) moveTo(aim());
  redraw();
}).observe(map);
new MutationObserver(() => {
  isLegendAsked = false;
  updateLegend();
}).observe(find('#cards'), { childList: true });
let width = 0;
new ResizeObserver(() => {
  if (strip.clientWidth === width) return;
  width = strip.clientWidth;
  showLegend();
  showStrip();
}).observe(strip);
let high = innerHeight;
addEventListener('resize', () => {
  if (innerHeight === high || isNarrow.matches) return;
  high = innerHeight;
  showStrip();
});

showMode();
// So that there is something to go back to.
window.history.replaceState({ ...entry(), isOpening, page }, '', `#${selected.id}`);
showAll();
openLater();
if (isWelcome) {
  // Nothing was chosen yet: Back leaves the site, and a reload begins anew.
  isSameStep = true;
  startTour(TOURS[0]!);
  isSameStep = isWelcome = false;
  window.history.replaceState({ ...entry(), isOpening }, '');
} else if (hasIntro) {
  isIntro = true;
  play();
}
if (members || settings.ascii) moveTo(begin());
void document.fonts.ready.then(() => redraw());
