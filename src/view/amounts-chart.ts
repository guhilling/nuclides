import type { Texts } from '../content/texts.ts';
import type { Chart } from '../model/chart.ts';
import { amounts } from '../model/amounts.ts';
import { formatShare, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { YEAR } from '../model/units.ts';
import { h, s } from './dom.ts';

const LINES = ['blue-strong', 'orange-soft', 'emerald-soft', 'magenta-strong', 'yellow-soft', 'violet-soft', 'red-strong'];

export const MARKS: [seconds: number, de: string, en: string][] = [
  [1e-21, '1 zs', '1 zs'], [1e-18, '1 as', '1 as'], [1e-15, '1 fs', '1 fs'], [1e-12, '1 ps', '1 ps'],
  [1e-9, '1 ns', '1 ns'], [1e-6, '1 µs', '1 µs'], [1e-3, '1 ms', '1 ms'], [1, '1 s', '1 s'], [60, '1 min', '1 min'],
  [3600, '1 h', '1 h'], [86_400, '1 Tag', '1 day'], [30 * 86_400, '30 Tage', '30 days'], [YEAR, '1 Jahr', '1 year'],
  [100 * YEAR, '100 Jahre', '100 years'], [1e4 * YEAR, '10.000 Jahre', '10,000 years'], [1e6 * YEAR, '1 Mio. Jahre', '1 m years'],
  [1e9 * YEAR, '1 Mrd. Jahre', '1 bn years'], [1e12 * YEAR, '1 Bio. Jahre', '1 tn years'], [1e15 * YEAR, '10¹⁵ Jahre', '10¹⁵ years'],
  [1e18 * YEAR, '10¹⁸ Jahre', '10¹⁸ years'], [1e21 * YEAR, '10²¹ Jahre', '10²¹ years'], [1e24 * YEAR, '10²⁴ Jahre', '10²⁴ years'],
];

/** "3,2 Tage": a time in the unit that fits. */
export function duration(seconds: number, lang: Lang): string {
  const units: [number, string, string][] = [
    [1e9 * YEAR, 'Milliarden Jahre', 'billion years'], [1e6 * YEAR, 'Millionen Jahre', 'million years'], [YEAR, 'Jahre', 'years'],
    [86_400, 'Tage', 'days'], [3600, 'Stunden', 'hours'], [60, 'Minuten', 'minutes'], [1, 'Sekunden', 'seconds'], [1e-3, 'ms', 'ms'], [1e-6, 'µs', 'µs'], [1e-9, 'ns', 'ns'],
    [1e-12, 'ps', 'ps'], [1e-15, 'fs', 'fs'], [1e-18, 'as', 'as'], [1e-21, 'zs', 'zs'], [0, 'ys', 'ys'],
  ];
  const [size, de, en] = units.find(([least]) => seconds >= least)!;
  const value = seconds / (size || 1e-24);
  const text = Number(value.toPrecision(value < 100 ? 2 : 3)).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB');
  return `${text} ${lang === 'de' ? de : en}`;
}

/** How much there is of each nuclide over time, with a slider to read the values off. */
export function drawAmounts(chart: Chart, start: Nuclide, texts: Texts, lang: Lang, width: number): HTMLElement {
  const found = amounts(chart, start);
  if (!found) return h('p', {}, texts.noAmounts);
  const { times, series } = found;
  const [first, last] = [Math.log10(times[0]!), Math.log10(times.at(-1)!)];
  const wide = Math.max(320, width * 0.72);
  const box = { left: 44, right: wide - 12, top: 14, bottom: 150 };
  const x = (seconds: number) => box.left + ((Math.log10(seconds) - first) / (last - first)) * (box.right - box.left);
  const y = (share: number) => box.bottom - share * (box.bottom - box.top);
  const main = [...series]
    .map(([nuclide, values]) => ({ nuclide, values, peak: Math.max(...values) }))
    .filter(({ peak }) => peak > 0.02)
    .sort((a, b) => b.peak - a.peak)
    .slice(0, LINES.length);
  const colourOf = new Map(main.map(({ nuclide }, i) => [nuclide, `var(--palette-${LINES[i]})`]));
  const every = Math.max(1, Math.floor(times.length / 500));
  const paths = main.map(({ nuclide, values, peak }) => {
    const points = values.flatMap((value, i) => (i % every || (value < 0.002 && peak < 0.9) ? [] : [`${x(times[i]!).toFixed(1)},${y(value).toFixed(1)}`]));
    return s('polyline', { points: points.join(' '), fill: 'none', stroke: colourOf.get(nuclide)!, 'stroke-width': 2.5 });
  });
  let previous = -Infinity;
  const names = main
    .map(({ nuclide, values, peak }) => ({ nuclide, peak, at: x(times[nuclide === start ? Math.floor(times.length * 0.06) : values.indexOf(peak)]!) }))
    .sort((a, b) => a.at - b.at)
    .map(({ nuclide, peak, at }) => {
      // Names at almost the same place go below each other.
      const lower = at - previous < 60 ? 16 : 0;
      previous = at;
      const edge = at > box.right - 40;
      return s('text', { x: edge ? box.right - 4 : at, y: Math.max(box.top + 4, y(peak)) + (peak < 0.25 ? -8 - lower : 14 + lower), 'text-anchor': edge ? 'end' : 'middle', class: 'sign' }, nuclide.id);
    });
  let lastMark = -Infinity;
  const marks = MARKS.filter(([seconds]) => {
    const at = x(seconds);
    if (at < box.left || at > box.right || at - lastMark < 78) return false;
    lastMark = at;
    return true;
  }).map(([seconds, de, en]) => [
    s('line', { x1: x(seconds), x2: x(seconds), y1: box.top, y2: box.bottom, class: 'grid' }),
    s('text', { x: x(seconds), y: box.bottom + 16, 'text-anchor': 'middle', class: 'tick' }, lang === 'de' ? de : en),
  ]);
  const cursor = s('line', { y1: box.top, y2: box.bottom, class: 'cursor' });
  const time = h('strong', {});
  const list = h('ul', {});
  const slider = h('input', { type: 'range', min: 0, max: times.length - 1, value: Math.floor(times.length / 2), 'aria-label': texts.timeAxis, style: `padding-inline:${box.left - 8}px 4px` });
  const read = () => {
    const i = Number(slider.value);
    cursor.setAttribute('x1', String(x(times[i]!)));
    cursor.setAttribute('x2', String(x(times[i]!)));
    time.textContent = duration(times[i]!, lang);
    slider.setAttribute('aria-valuetext', time.textContent);
    const there = [...series].filter(([, values]) => values[i]! > 1e-9).sort((a, b) => b[1][i]! - a[1][i]!).slice(0, 14);
    list.replaceChildren(
      ...there.map(([nuclide, values]) =>
        h('li', {}, h('span', { style: `border-bottom:3px solid ${colourOf.get(nuclide) ?? 'transparent'}` }, nuclide.id), formatShare(values[i]! * 100, lang)),
      ),
    );
  };
  slider.addEventListener('input', read);
  const svg = s(
    'svg',
    { viewBox: `0 0 ${wide} ${box.bottom + 22}`, role: 'img', 'aria-label': texts.amountsOf(start.id) },
    [0, 0.5, 1].map((share) => [
      s('line', { x1: box.left, x2: box.right, y1: y(share), y2: y(share), class: 'grid' }),
      s('text', { x: box.left - 6, y: y(share) + 4, 'text-anchor': 'end', class: 'tick' }, `${share * 100} %`),
    ]).flat(),
    marks.flat(), paths, names, cursor,
  );
  svg.addEventListener('pointermove', (event) => {
    const { left, width: shown } = svg.getBoundingClientRect();
    const at = (((event.clientX - left) / shown) * wide - box.left) / (box.right - box.left);
    slider.value = String(Math.round(Math.max(0, Math.min(1, at)) * (times.length - 1)));
    read();
  });
  read();
  return h('div', { class: 'amounts' }, h('div', {}, svg, slider), h('div', {}, time, list));
}
