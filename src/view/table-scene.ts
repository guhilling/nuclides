import type { Chart } from '../model/chart.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { isPrimordial, lifeScale } from '../model/scale.ts';
import { mainNuclide } from '../model/search.ts';
import { drawMark, inkOn, mix, rimOn } from './colours.ts';
import { FAINT, FONT, type Camera, type Look, type Point, type Scene } from './scene.ts';

/** Column and row in the periodic table, both from 0. The lanthanides and actinides have rows of their own. */
export function placeOf(z: number): [column: number, row: number] {
  if (z === 0) return [1, 0]; // the neutron, while it is chosen: beside hydrogen, into which it decays
  if (z >= 57 && z <= 71) return [z - 57 + 2, 7.35];
  if (z >= 89 && z <= 103) return [z - 89 + 2, 8.35];
  const noble = [2, 10, 18, 36, 54, 86, 118];
  const row = noble.findIndex((last) => z <= last);
  const first = row ? noble[row - 1]! + 1 : 1;
  const column = z - first;
  const fromRight = noble[row]! - z;
  // Groups 1 and 2 stand on the left, everything else is counted from the right.
  return [column < 2 && !(row === 0 && column === 1) ? column : 17 - fromRight, row];
}

/** The largest squares of which 47, the isotopes of tungsten, fit into the area. */
export function cellSize(width: number, height: number): number {
  let best = 0;
  for (let columns = 4; columns <= 20; columns++) best = Math.max(best, Math.min(width / columns, height / Math.ceil(47 / columns)));
  return best;
}

const COLUMNS = 18;
const ROWS = 9.35;

type Box = [x: number, y: number, width: number, height: number];

/** The periodic table; each element's tile holds all its isotopes, the lightest first. */
export class TableScene implements Scene {
  readonly bend = 0.22;
  unit = 1;
  /** No element, so it shows only while it is the chosen nuclide. */
  hasNeutron = false;
  #chart: Chart;
  #elements: { z: number; isotopes: Nuclide[]; main: Nuclide }[];
  #tiles = new Map<number, Box>();
  #cells = new Map<Nuclide, Box>();

  constructor(chart: Chart) {
    this.#chart = chart;
    this.#elements = Array.from({ length: 119 }, (_, z) => ({
      z,
      isotopes: chart.ground.filter((x) => x.z === z).sort((a, b) => a.n - b.n),
      main: mainNuclide(chart, z)!,
    }));
  }

  layout(width: number, height: number, camera: Camera, { settings }: Look): void {
    const margin = Math.min(16, width * 0.02);
    // Tiles may be a little wider or taller than square, to use the window.
    const across = (width - 2 * margin) / COLUMNS;
    const down = (height - 2 * margin) / ROWS;
    const w = Math.min(across, down * 1.5) * camera.zoom;
    const h = Math.min(down, across * 1.35) * camera.zoom;
    const left = width / 2 - (w * COLUMNS) / 2 + camera.x;
    const top = height / 2 - (h * ROWS) / 2 + camera.y;
    const gap = Math.max(1, w * 0.03);
    this.#cells.clear();
    let unit = 0;
    for (const { z, isotopes } of this.#elements) {
      const [column, row] = placeOf(z);
      const tile: Box = [left + column * w + gap, top + row * h + gap, w - 2 * gap, h - 2 * gap];
      this.#tiles.set(z, tile);
      const pad = w * 0.05;
      const head = tile[3] * 0.37;
      const area: Box = [tile[0] + pad, tile[1] + head, tile[2] - 2 * pad, tile[3] - head - pad];
      const count = isotopes.length;
      if (settings.cells === 'bars') {
        // All elements on one scale, so that a long row of isotopes looks long.
        const step = area[2] / 50;
        const start = area[0] + (area[2] - step * count) / 2;
        isotopes.forEach((x, i) => {
          const tall = Math.max(1, area[3] * lifeScale(x));
          this.#cells.set(x, [start + i * step, area[1] + area[3] - tall, step, tall]);
        });
        unit = step * 2.4;
      } else {
        const size = cellSize(area[2], area[3]);
        const columns = Math.floor(area[2] / size + 1e-6);
        isotopes.forEach((x, i) => {
          this.#cells.set(x, [area[0] + (i % columns) * size, area[1] + Math.floor(i / columns) * size, size, size]);
        });
        unit = size;
      }
    }
    this.unit = unit;
  }

  draw(g: CanvasRenderingContext2D, look: Look): void {
    const { colours, settings, names } = look;
    for (const { z, isotopes, main } of this.#elements) {
      if (!z && !this.hasNeutron) continue;
      const [x, y, w, h] = this.#tiles.get(z)!;
      const shown = Math.max(...isotopes.map(look.opacity));
      const isDim = isotopes.every(look.isDim);
      g.globalAlpha = shown;
      g.fillStyle = isDim ? mix(colours.card.fill, colours.background, look.behind()) : colours.card.fill;
      g.strokeStyle = isDim ? mix(colours.card.rim, colours.background, look.behind()) : colours.card.rim;
      g.lineWidth = 1.2;
      if (isotopes.some(look.isMarked)) [g.strokeStyle, g.lineWidth] = [colours.text, 2.4];
      g.beginPath();
      g.roundRect(x, y, w, h, w * 0.07);
      g.fill();
      g.stroke();
      if (shown > FAINT) {
        g.fillStyle = isDim ? mix(colours.text, colours.background, 0.8) : colours.text;
        g.font = `700 ${Math.min(h * 0.27, w * 0.36)}px ${FONT}`;
        g.fillText(main.symbol, x + w * 0.07, y + h * 0.29);
        const free = w * 0.83 - g.measureText(main.symbol).width;
        g.textAlign = 'right';
        g.font = `500 ${Math.min(h * 0.16, w * 0.2)}px ${FONT}`;
        if (z) g.fillText(String(z), x + w * 0.93, y + h * 0.18);
        if (w > 84) {
          g.font = `450 ${h * 0.105}px ${FONT}`;
          g.fillText(names[z]!, x + w * 0.93, y + h * 0.31, free);
        }
        g.textAlign = 'left';
      }
      for (const isotope of isotopes) {
        const opacity = look.opacity(isotope);
        if (!opacity) continue;
        const [cx, cy, cw, ch] = this.#cells.get(isotope)!;
        const gap = settings.cells === 'bars' ? cw * 0.1 : Math.min(1, cw * 0.08);
        g.globalAlpha = opacity;
        const ancient = settings.primordial && isPrimordial(isotope);
        const bands = ancient || (cw > 9 && settings.cells === 'grid') ? look.bands(isotope) : null;
        g.fillStyle = look.fill(isotope);
        g.fillRect(cx + gap, cy + gap, cw - 2 * gap, Math.max(1, ch - 2 * gap));
        const rim = cw > 4.5 && settings.cells === 'grid' && !look.isDim(isotope) ? rimOn(look.fill(isotope), colours.card.fill) : null;
        let from = cy + gap;
        for (const [colour, share] of bands ?? []) {
          g.fillStyle = colour;
          g.fillRect(cx + gap, from, cw - 2 * gap, (ch - 2 * gap) * share);
          from += (ch - 2 * gap) * share;
        }
        if (rim) {
          g.strokeStyle = rim;
          g.lineWidth = Math.min(1.5, cw * 0.11);
          const inset = gap + g.lineWidth / 2;
          g.strokeRect(cx + inset, cy + inset, cw - 2 * inset, ch - 2 * inset);
        }
        if (cw > 17 && settings.cells === 'grid') {
          g.fillStyle = bands ? inkOn(bands[0]![0]) : look.ink(isotope);
          g.textAlign = 'center';
          g.font = `600 ${cw * 0.4}px ${FONT}`;
          g.fillText(String(isotope.a), cx + cw / 2, cy + ch * (bands && ancient ? 0.44 : 0.64));
          g.textAlign = 'left';
        }
      }
    }
    g.globalAlpha = 1;
    for (const [isotope, [, , cw]] of this.#cells) {
      if (look.isMarked(isotope)) drawMark(g, colours, this.corners(isotope), cw);
    }
  }

  /** Frames the elements a chain runs through. */
  outline(g: CanvasRenderingContext2D, z: number, colour: string, width: number): void {
    const [x, y, w, h] = this.#tiles.get(z)!;
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    g.roundRect(x, y, w, h, w * 0.07);
    g.stroke();
  }

  corners({ z, n }: Nuclide): Point[] {
    const [x, y, w, h] = this.#cells.get(this.#chart.at(z, n)[0]!)!;
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  glow({ z }: Nuclide): { at: Point; size: number } {
    const [x, y, w, h] = this.#tiles.get(z)!;
    return { at: [x + w / 2, y + h / 2], size: w * 1.5 };
  }

  centre({ n, z, level }: Nuclide): Point {
    const [x, y, w, h] = this.#cells.get(this.#chart.at(z, n)[0]!)!;
    const aside = level ? this.unit * 0.3 : 0;
    // On a bar the lines meet at its top.
    return [x + w / 2 + aside, (h > w * 1.01 || h < w * 0.99 ? y : y + h / 2) - aside];
  }

  hit(x: number, y: number): Nuclide | null {
    for (const { z, isotopes, main } of this.#elements) {
      if (!z && !this.hasNeutron) continue;
      const [left, top, w, h] = this.#tiles.get(z)!;
      if (x < left || x > left + w || y < top || y > top + h) continue;
      const bars = isotopes.every((isotope) => this.#cells.get(isotope)![1] + this.#cells.get(isotope)![3] > top + h * 0.8);
      for (const isotope of isotopes) {
        const [cx, cy, cw, ch] = this.#cells.get(isotope)!;
        // A bar can be hit over its whole height.
        if (x >= cx && x < cx + cw && (bars ? y > top + h * 0.37 : y >= cy && y < cy + ch)) return isotope;
      }
      return main;
    }
    return null;
  }

  /** Left and right to the next isotope and on to the next element, up and down within the group. */
  neighbour(nuclide: Nuclide, dx: number, dy: number): Nuclide | null {
    if (dy) {
      const [column, row] = placeOf(nuclide.z);
      const near = this.#elements
        .map(({ z, main }) => ({ main, place: placeOf(z) }))
        .filter(({ main, place }) => main.z > 0 && place[0] === column && (dy > 0 ? place[1] < row : place[1] > row))
        .sort((a, b) => Math.abs(a.place[1] - row) - Math.abs(b.place[1] - row));
      return near[0]?.main ?? null;
    }
    const { isotopes } = this.#elements[nuclide.z]!;
    const place = isotopes.findIndex(({ n }) => n === nuclide.n);
    return isotopes[place + dx] ?? this.#elements[nuclide.z + dx]?.isotopes.at(dx > 0 ? 0 : -1) ?? null;
  }
}
