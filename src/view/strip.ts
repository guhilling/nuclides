import type { Chart, Flow } from '../model/chart.ts';
import { daughterOf } from '../model/decay.ts';
import { formatShare, lifeOf, signOf, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import type { Texts } from '../content/texts.ts';
import { inkOn } from './colours.ts';
import { explain } from './explain.ts';
import { s } from './dom.ts';
import { goalsOf, lineStyle } from './overlay.ts';
import type { Look } from './scene.ts';

/**
 * Where each nuclide of a chain goes: the main chain in one row, side ways in rows above and below.
 * The column is the longest way from the start, so every line leads to the right.
 */
export function arrange(chart: Chart, flow: Flow, isInto = false): Map<Nuclide, [column: number, row: number]> {
  const columns = new Map<Nuclide, number>();
  for (const x of flow.nuclides) columns.set(x, 0);
  for (const { from, to } of flow.edges) if (to) columns.set(to, Math.max(columns.get(to)!, columns.get(from)! + 1));
  // Ways that lead to one end stand in the columns by how far they are from it.
  if (flow.edges.length && isInto) {
    const left = new Map<Nuclide, number>(flow.nuclides.map((x) => [x, 0]));
    for (const { from, to } of [...flow.edges].reverse()) left.set(from, Math.max(left.get(from)!, left.get(to!)! + 1));
    const most = Math.max(...left.values());
    for (const [x, steps] of left) columns.set(x, most - steps);
  }
  const main = new Set(chart.mainChain(flow.nuclides[0]!));
  const places = new Map<Nuclide, [number, number]>();
  const taken = new Set<string>();
  // A main chain line that skips columns crosses them in the middle row; side ways never use that row.
  for (const x of flow.nuclides) {
    const column = columns.get(x)!;
    let row = 0;
    if (!main.has(x)) for (row = -1; taken.has(`${column},${row}`); row = row < 0 ? -row : -row - 1);
    taken.add(`${column},${row}`);
    places.set(x, [column, row]);
  }
  return places;
}

const TILE = 46;

/** How much smaller a chain has to be to fit; never larger than drawn. */
export const fitting = ([w, h]: readonly [number, number], [width, height]: readonly [number, number], least = 0): number => Math.max(least, Math.min(1, width / w, height / h));

export function drawChain(chart: Chart, flow: Flow, look: Look, texts: Texts, lang: Lang, [width, height]: readonly [number, number], least: number, isInto = false): SVGSVGElement {
  const places = arrange(chart, flow, isInto);
  const all = [...places.values()];
  const columns = Math.max(...all.map(([column]) => column)) + 1;
  const rows = all.map(([, row]) => row);
  const [top, bottom] = [Math.min(...rows), Math.max(...rows)];
  const across = Math.max(78, Math.min(130, (width - 8) / columns));
  const down = 86;
  const at = (x: Nuclide): [number, number] => {
    const [column, row] = places.get(x)!;
    return [across * (column + 0.5), 28 + (row - top) * down];
  };
  // A decay without a daughter's tile is only named, and needs room for it after the last one.
  const ends = flow.edges.some(({ from, to }) => !to && places.get(from)![0] === columns - 1);
  const [w, h] = [across * columns + (ends ? 70 : 0), (bottom - top + 1) * down + 4];
  const tipOf = ({ mode, share, assumed }: Flow['edges'][number]) => explain(mode, share, assumed, texts, lang);
  // What does not fit between two tiles is left to the tip.
  const fits = (text: string) => text.length * 6.6 < across - TILE;
  const lines = [];
  const signs = [];
  for (const edge of [...flow.edges].sort((a, b) => a.probability - b.probability)) {
    const [x1, y1] = at(edge.from);
    const { width: thick, colour } = lineStyle(edge, look, 12);
    if (!edge.to) {
      // Above the line, unless that place is taken by another way or by the name of the next decay.
      const isTaken = flow.edges.some(({ from, to }) => from === edge.from && to && places.get(to)![1] <= places.get(from)![1]);
      const isLast = places.get(edge.from)![0] === columns - 1;
      const end = `${signOf(edge.mode)} → ${daughterOf(edge.from, edge.mode) ?? texts.fissionTo}`;
      signs.push(s('text', { x: x1 + TILE / 2 + 3, y: y1 + (isTaken ? 20 : -14), class: 'sign', 'data-tip': tipOf(edge) }, isLast || fits(end) ? end : `${signOf(edge.mode)} →`));
      continue;
    }
    const [x2, y2] = at(edge.to);
    const middle = (x1 + x2) / 2;
    lines.push(s('path', { d: `M${x1},${y1}C${middle},${y1} ${middle},${y2} ${x2},${y2}`, stroke: colour, 'stroke-width': thick, fill: 'none', 'data-to': edge.to.id, 'data-tip': tipOf(edge) }));
    const share = edge.share < 0.995 ? ` ${formatShare(edge.share * 100, lang)}` : '';
    // On the side of a slanting line where no other line runs.
    const side = y1 === y2 ? 0 : (y2 < y1 ? -1 : 1) * (Math.abs(places.get(edge.to)![1]) > Math.abs(places.get(edge.from)![1]) ? 1 : -1) * (y2 < y1 ? 1 : -1);
    const anchor = side < 0 ? 'end' : side > 0 ? 'start' : 'middle';
    signs.push(s('text', { x: middle + side * 9, y: (y1 + y2) / 2 + (side ? 4 : -9), class: 'sign', 'text-anchor': anchor, 'data-tip': tipOf(edge) }, side || fits(signOf(edge.mode) + share) ? signOf(edge.mode) + share : signOf(edge.mode)));
  }
  const goals = new Set(goalsOf({ nuclide: flow.nuclides[0]!, flow, isInto }));
  const tiles = flow.nuclides.map((x) => {
    const [cx, cy] = at(x);
    const fill = look.fill(x);
    return s(
      'a',
      { href: `#${x.id}`, 'data-id': x.id, class: goals.has(x) ? 'goal' : null, style: `--goal:${look.colours.goal}` },
      s('rect', { x: cx - TILE / 2, y: cy - TILE / 2, width: TILE, height: TILE, rx: 9, class: 'under' }),
      s('rect', { x: cx - TILE / 2, y: cy - TILE / 2, width: TILE, height: TILE, rx: 9, class: 'tile', fill, style: `--own:${fill}`, stroke: look.colours.muted, 'stroke-width': 0.5 }),
      s('text', { x: cx, y: cy - 6, style: `fill:${inkOn(fill)}`, class: 'mass' }, `${x.a}${x.level}`),
      ' ',
      s('text', { x: cx, y: cy + 13, style: `fill:${inkOn(fill)}`, class: 'symbol' }, x.symbol),
      ' ',
      s('text', { x: cx, y: cy + TILE / 2 + 15, class: 'life' }, short(lifeOf(x, lang), lang)),
    );
  });
  const scale = fitting([w, h], [width, height], least);
  return s('svg', { viewBox: `0 0 ${w} ${h}`, width: w * scale, height: h * scale, class: 'chain' }, lines, signs, tiles);
}

/** Long units cut to what fits below a tile. */
const short = (text: string, lang: Lang): string =>
  lang === 'de'
    ? text.replace(/Milliarden/, 'Mrd.').replace(/Millionen/, 'Mio.').replace(/Billionen/, 'Bio.').replace('Sekunden', 's').replace('Minuten', 'min').replace('Stunden', 'h')
    : text.replace(/billion/, 'bn').replace(/million/, 'm').replace('seconds', 's').replace('minutes', 'min').replace('hours', 'h');
