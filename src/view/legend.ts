import type { Texts } from '../content/texts.ts';
import type { Family } from '../model/decay.ts';
import type { Settings } from '../settings.ts';
import type { Colours } from './colours.ts';
import { h, s } from './dom.ts';
import { icon } from './icons.ts';

interface State {
  settings: Settings;
  colours: Colours;
  /** The kind of decay everything else steps back behind. */
  family: Family | null;
  /** What the arrows of the chosen area stand for, if it has any. */
  reaction: string | null;
  hasArea: boolean;
}

interface Actions {
  filter(family: Family | null): void;
  close(): void;
}

const square = (colour: string) => h('i', { style: `background:${colour}` });
const sign = (...children: SVGElement[]) => s('svg', { viewBox: '0 0 34 18', 'aria-hidden': 'true' }, children);

/** What the colours and signs on the map mean; whatever needs more words says so when the pointer rests on it. */
export function legend(t: Texts, { settings, colours, family, reaction, hasArea }: State, { filter, close }: Actions): Node[] {
  const told = (tip: string) => ({ 'data-tip': tip, 'aria-description': tip });
  const items: Node[] = [];
  if (settings.colour === 'decay') {
    items.push(h('span', told(t.legend.stable), square(colours.stable), t.stable));
    for (const key of ['beta-minus', 'beta-plus', 'alpha', 'fission', 'proton', 'neutron'] as const) {
      items.push(h('button', { 'aria-pressed': String(family === key), ...told(`${t.emits[key]}. ${t.legend.filter}`), onclick: () => filter(family === key ? null : key) }, square(colours.family[key]), t.families[key]));
    }
    if (settings.primordial) items.push(h('span', told(t.primordialLong), square(`linear-gradient(${colours.stable} 50%, ${colours.family.alpha} 50%)`), t.primordial));
    if (family) items.push(h('button', { onclick: () => filter(null) }, t.legendAll));
  } else {
    const [first, , , end] = t.ramp[settings.colour];
    if (settings.colour === 'life') items.push(h('span', {}, square(colours.stable), t.stable));
    const inner = t.ramp[settings.colour].slice(1, 3).filter(Boolean);
    items.push(h('span', { 'data-tip': inner.join(' · ') || null }, first!, h('span', { class: 'ramp' }, colours.ramp.map(square)), end!));
  }
  items.push(h('span', {}, square(colours.unknown), t.unknown));

  const line = (attributes: Record<string, unknown>) => s('path', { d: 'M3 14Q17 0 31 14', fill: 'none', 'stroke-linecap': 'round', ...attributes });
  const arrow = (colour: string) => sign(s('path', { d: 'M2 9H26', stroke: colour, 'stroke-width': 2.5 }), s('path', { d: 'M32 9l-9-5v10z', fill: colour }));
  const ring = (colour: string) => sign(s('rect', { x: 9, y: 1.5, width: 15, height: 15, rx: 3, fill: 'none', stroke: colour, 'stroke-width': 2.5 }), s('circle', { cx: 16.5, cy: 9, r: 3, fill: colour }));
  const star = Array.from({ length: 8 }, (_, i) => {
    const [x, y] = [Math.cos(i * 0.785 + 0.2), Math.sin(i * 0.785 + 0.2)];
    return `M${(17 + x * 3.6).toFixed(1)} ${(9 + y * 3.6).toFixed(1)}L${(17 + x * 8).toFixed(1)} ${(9 + y * 8).toFixed(1)}`;
  }).join('');
  const signs: [SVGSVGElement, string, string][] = [
    [ring(colours.chosen), t.legend.chosen, t.legend.chosenLong],
    [ring(colours.goal), t.legend.goal, t.legend.goalLong],
    [sign(line({ stroke: colours.accent, 'stroke-width': 5 })), t.legend.chain, t.legend.chainLong],
    [sign(line({ stroke: colours.accent, 'stroke-width': 2, 'stroke-dasharray': '4 4' })), t.legend.ways, t.legend.waysLong],
    [sign(s('path', { d: star, stroke: colours.family.fission, 'stroke-width': 2 })), t.legend.burst, `${t.emits.fission}. ${t.legend.burstLong}`],
  ];
  if (reaction) signs.push([arrow(colours.text), reaction, t.legend.reactionLong], [arrow(colours.accent), t.routeDecay, t.legend.routeLong]);
  if (hasArea) signs.push([sign(s('rect', { x: 2, y: 2, width: 14, height: 14, fill: colours.family['beta-minus'], stroke: colours.text, 'stroke-width': 2 }), s('rect', { x: 22, y: 5, width: 8, height: 8, fill: colours.family['beta-minus'] })), t.legend.area, t.legend.areaLong]);
  const hasMagic = settings.view === 'plot' ? !settings.bars && [settings.plotX, settings.plotY].some((x) => x === 'n' || x === 'z') : settings.view !== 'table';
  if (settings.magic && hasMagic) signs.push([sign(s('path', { d: 'M3 6H31M3 12H31', stroke: colours.muted, 'stroke-width': 1.5 })), t.legend.magic, t.legend.magicLong]);
  return [
    h('button', { class: 'icon', 'aria-label': t.legend.hide, 'data-tip': t.legend.hide, onclick: close }, icon('close')),
    h('div', { class: 'colours' }, h('h2', {}, t.legend.title), items),
    h('ul', {}, signs.map(([picture, text, tip]) => h('li', told(tip), picture, text))),
  ];
}
