import { AREAS, type Area } from '../content/areas.ts';
import type { Texts } from '../content/texts.ts';
import { TOURS, type Tour } from '../content/tours.ts';
import { stopsOf } from '../model/tour.ts';
import type { Chart, Flow } from '../model/chart.ts';
import { familyOf } from '../model/decay.ts';
import { formatShare, lifeOf, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { inkOn } from './colours.ts';
import { nameOf } from './details.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import type { Look } from './scene.ts';

/** A phone shows one thing at a time. */
export const PAGES = ['nuclide', 'map', 'find'] as const;
export type Page = (typeof PAGES)[number];

export function tabs(page: Page, texts: Texts, open: (page: Page) => void): Node[] {
  const icons = { nuclide: 'atom', map: 'grid', find: 'compass' };
  return PAGES.map((name) => h('button', { 'aria-current': page === name && 'page', onclick: () => open(name) }, icon(icons[name]), texts.phone.pages[name]));
}

const tile = (nuclide: Nuclide, look: Look, content: (Node | string)[], more: Record<string, string | null> = {}) => {
  const fill = look.fill(nuclide);
  return h('a', { href: `#${nuclide.id}`, 'data-id': nuclide.id, style: `background:${fill};color:${inkOn(fill)}`, ...more }, ...content);
};

/** The isotopes of the element in their order; a predicted one is only there while it is the chosen one. */
export const isotopesOf = ({ z, n }: Nuclide, chart: Chart): Nuclide[] => chart.ground.filter((x) => x.z === z && (x.year !== null || x.n === n)).sort((a, b) => a.n - b.n);

/** The isotope before or after, where there is one. */
export function besides(nuclide: Nuclide, by: number, chart: Chart): Nuclide | undefined {
  const all = isotopesOf(nuclide, chart);
  return all[all.findIndex(({ n }) => n === nuclide.n) + by];
}

export interface Touched {
  x: number;
  y: number;
  time: number;
}

/** 1 for a swipe to the left, which leads on, -1 for one to the right, 0 for anything else. */
export function swipeOf(from: Touched, to: Touched, width: number): -1 | 0 | 1 {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // At the edges, a swipe is the browser's own way back.
  if (from.x < 24 || from.x > width - 24 || to.time - from.time > 600) return 0;
  if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

/** All isotopes of the element side by side: the way to the neighbours without the map. */
export const isotopes = (nuclide: Nuclide, chart: Chart, look: Look): Node[] =>
  isotopesOf(nuclide, chart).map((x) => tile(x, look, [String(x.a)], { 'aria-label': x.id, 'aria-current': x.z === nuclide.z && x.n === nuclide.n ? 'true' : null }));

/** The chain from top to bottom, which is how a phone is read. What branches off is named where it does. */
export function steps(flow: Flow, look: Look, texts: Texts, lang: Lang): HTMLElement {
  const chain = [flow.nuclides[0]!];
  const next = (x: Nuclide) => flow.edges.filter(({ from, to }) => from === x && to).sort((a, b) => b.share - a.share)[0];
  for (let edge = next(chain[0]!); edge?.to && !chain.includes(edge.to); edge = next(edge.to)) chain.push(edge.to);
  const name = (mode: string, share: number) => `${nameOf(mode, texts, true)}${share < 0.995 ? ` · ${formatShare(share * 100, lang)}` : ''}`;
  return h(
    'ol',
    { class: 'steps' },
    chain.map((x, i) => {
      const main = next(x);
      const aside = flow.edges.filter((edge) => edge.from === x && edge !== main);
      const into = flow.edges.filter((edge) => edge.to === x && edge.from !== chain[i - 1] && !chain.includes(edge.from));
      return h(
        'li',
        { class: i === chain.length - 1 && chain.length > 1 ? 'goal' : null },
        tile(x, look, [h('sup', {}, `${x.a}${x.level}`), x.symbol]),
        h('div', {}, h('b', {}, lifeOf(x, lang)), into.map(({ from, mode, share }) => h('small', {}, `${texts.phone.alsoFrom} `, h('a', { href: `#${from.id}` }, from.id), ` · ${name(mode, share)}`))),
        main && h('p', { style: `--mode:${look.colours.family[familyOf(main.mode)]}` }, name(main.mode, main.share), aside.map(({ to, mode, share }) => h('small', {}, `${name(mode, share)} → `, to ? h('a', { href: `#${to.id}` }, to.id) : texts.fissionTo))),
      );
    }),
  );
}

interface Actions {
  start(tour: Tour): void;
  explore(area: string): void;
  /** Only in the nerd mode, which a link can lead to. */
  leaveNerd: (() => void) | null;
}

/** What there is to look at, and where there is more of it. */
export function finder(texts: Texts, lang: Lang, area: Area | null, { start, explore, leaveNerd }: Actions): Node[] {
  const t = texts.phone;
  const share = async (event: Event) => {
    const button = event.currentTarget as HTMLElement;
    const link = { title: texts.title, url: `${location.origin}${location.pathname}${area ? `?area=${area.id}` : ''}${location.hash}` };
    try {
      if (navigator.share) await navigator.share(link);
      else {
        await navigator.clipboard.writeText(link.url);
        button.textContent = t.copied;
      }
    } catch {
      // Called off by the visitor.
    }
  };
  const areas = (isNerdy: boolean) =>
    h('ul', { class: 'tours' }, AREAS.filter(({ group }) => (group === 'nerdy') === isNerdy).map(({ id, title }) => h('li', {}, h('button', { 'aria-pressed': String(area?.id === id), onclick: () => explore(id) }, title[lang]))));
  return [
    h('section', { class: 'desktop' }, h('h2', {}, t.desktopTitle), h('p', {}, t.desktop), h('button', { class: 'quiet', onclick: share }, t.share)),
    h('h2', {}, texts.tours),
    h('ul', { class: 'tours' }, TOURS.map((tour) => h('li', {}, h('button', { onclick: () => start(tour) }, h('strong', {}, tour.title[lang]), h('small', {}, texts.steps(stopsOf(tour.steps).length)))))),
    h('h2', {}, texts.areaLabel),
    areas(false),
    ...(leaveNerd ? [h('h2', {}, texts.areaGroups.nerdy), areas(true), h('button', { class: 'quiet leave', onclick: leaveNerd }, t.leaveNerd)] : []),
  ];
}
