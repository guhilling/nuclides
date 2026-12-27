import type { Chart } from '../model/chart.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { isPrimordial, lifeScale } from '../model/scale.ts';
import { colourAt, drawMark, inkOn, luminance, mix, type Band, rimOn } from './colours.ts';
import { FAINT, FONT, isInside, polygon, type Camera, type Look, type Point, type Scene, MINOR, SMALL } from './scene.ts';
import { lifeOf } from '../model/format.ts';
import type { Settings } from '../settings.ts';

export const MAGIC = [2, 8, 20, 28, 50, 82, 126];

/** Of the tallest pillar, in tiles. */
const HEIGHT = 14;
const MIDDLE = { n: 85, z: 55 };

/** The chart of nuclides: neutrons to the right, protons upwards, and with a tilt the height as well. */
export class ChartScene implements Scene {
  readonly bend = 0;
  unit = 1;
  #chart: Chart;
  #heights = new Map<Nuclide, number>();
  #heightBy = '';
  #order: Nuclide[] = [];
  #orderKey = '';
  /** How high each tile stands now: nothing while it is faded. */
  #raised = new Map<Nuclide, number>();
  #polygons = new Map<Nuclide, Point[]>();
  /** Between a tile and its neighbours: wide around what is outside the chosen area. */
  #gaps = new Map<Nuclide, number>();
  #origin: Point = [0, 0];
  #cos = 1;
  #sin = 0;
  #flatness = 1;
  #rise = 0;
  #tilt = 0;
  #size = { width: 0, height: 0, zoom: 1 };
  #lows = new Map<number, number>();

  constructor(chart: Chart) {
    this.#chart = chart;
    for (const { a, massExcess } of chart.ground) {
      if (massExcess !== null) this.#lows.set(a, Math.min(massExcess, this.#lows.get(a) ?? Infinity));
    }
    for (const nuclide of chart.ground) this.#order.push(nuclide);
  }

  #heightOf(nuclide: Nuclide, by: 'life' | 'valley'): number {
    if (by === 'life') return lifeScale(nuclide);
    // The energy a beta decay could still set free, up to 40 MeV; the root shows the bottom of the valley better.
    const above = nuclide.massExcess === null ? 0 : nuclide.massExcess - this.#lows.get(nuclide.a)!;
    return 0.03 + 0.8 * Math.sqrt(Math.min(1, above / 40_000));
  }

  #project(n: number, z: number, height: number): Point {
    const x = n - MIDDLE.n;
    const y = z - MIDDLE.z;
    const across = x * this.#cos - y * this.#sin;
    const away = x * this.#sin + y * this.#cos;
    return [
      this.#origin[0] + across * this.unit,
      this.#origin[1] - (away * this.#flatness + height * HEIGHT * this.#rise) * this.unit,
    ];
  }

  layout(width: number, height: number, camera: Camera, { settings, opacity, isDim, isOutside, isMarked, isMinor }: Look): void {
    this.#size = { width, height, zoom: camera.zoom };
    const { tilt } = camera;
    this.#tilt = tilt;
    const yaw = camera.yaw * tilt;
    const pitch = camera.pitch * tilt;
    this.#cos = Math.cos(yaw);
    this.#sin = Math.sin(yaw);
    this.#flatness = Math.cos(pitch);
    this.#rise = Math.sin(pitch);
    if (this.#heightBy !== settings.height) {
      this.#heightBy = settings.height;
      for (const nuclide of this.#chart.ground) this.#heights.set(nuclide, this.#heightOf(nuclide, settings.height));
    }
    // Fits the whole chart in, whatever the angle.
    this.unit = 1;
    this.#origin = [0, 0];
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const x of this.#chart.ground) {
      const [px, py] = this.#project(x.n + 0.5, x.z + 0.5, this.#heights.get(x)! * tilt);
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    const margin = Math.min(36, width * 0.04);
    const fit = Math.min((width - 2 * margin) / (box.right - box.left + 2), (height - 2 * margin) / (box.bottom - box.top + 2));
    this.unit = Math.max(0.5, fit) * camera.zoom;
    this.#origin = [
      width / 2 - ((box.left + box.right) / 2) * this.unit + camera.x,
      height / 2 - ((box.top + box.bottom) / 2) * this.unit + camera.y,
    ];

    const key = yaw.toFixed(2);
    if (key !== this.#orderKey) {
      this.#orderKey = key;
      const away = ({ n, z }: Nuclide) => n * this.#sin + z * this.#cos;
      this.#order.sort((a, b) => away(b) - away(a));
    }
    const gap = this.unit > 5 ? 0.05 : 0.02;
    this.#polygons.clear();
    // One of few that stands alone among small ones can be larger without covering any.
    const isAlone = ({ z, n }: Nuclide) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => (!i && !j) || !this.#chart.at(z + i, n + j).some((x) => !isOutside(x))));
    for (const x of this.#order) {
      const raised = isDim(x) || opacity(x) <= FAINT ? 0 : this.#heights.get(x)! * tilt;
      this.#raised.set(x, raised);
      this.#gaps.set(x, isOutside(x) ? (1 - (isMinor(x) ? MINOR : SMALL)) / 2 : isMarked(x) && isAlone(x) ? -0.18 : gap);
      const top = this.#top(x, this.#gaps.get(x)!, raised);
      const visible = top.some(([px, py]) => px > -50 && px < width + 50 && py > -300 && py < height + 300);
      if (visible) this.#polygons.set(x, top);
    }
  }

  #top({ n, z }: Nuclide, gap: number, height: number): Point[] {
    return [
      this.#project(n + gap, z + gap, height),
      this.#project(n + 1 - gap, z + gap, height),
      this.#project(n + 1 - gap, z + 1 - gap, height),
      this.#project(n + gap, z + 1 - gap, height),
    ];
  }

  draw(g: CanvasRenderingContext2D, look: Look): void {
    const { colours, settings, texts } = look;
    const flat = this.#tilt < 0.01;
    if (flat) this.#drawAxes(g, look);
    for (const x of this.#order) {
      const top = this.#polygons.get(x);
      if (!top) continue;
      const opacity = look.opacity(x);
      if (!opacity) continue;
      g.globalAlpha = opacity;
      const fill = look.fill(x);
      if (!flat && opacity > FAINT && !look.isDim(x)) {
        const ground = this.#top(x, this.#gaps.get(x)!, 0);
        // A black pillar needs lighter sides to have any shape.
        const side = luminance(fill) < 0.01 ? mix('#ffffff', fill, 0.3) : fill;
        const faces: [number, number, number, number][] = [
          [0, 1, 0, -1],
          [1, 2, 1, 0],
          [2, 3, 0, 1],
          [3, 0, -1, 0],
        ];
        for (const [i, j, east, north] of faces) {
          const facing = -(east * this.#sin + north * this.#cos);
          if (facing <= 0.001) continue;
          polygon(g, [top[i]!, top[j]!, ground[j]!, ground[i]!]);
          g.fillStyle = mix(side, '#000000', 0.45 + 0.3 * facing);
          g.fill();
        }
      }
      polygon(g, top);
      g.fillStyle = fill;
      g.fill();
      const bands = this.unit > 3 ? look.bands(x) : null;
      if (bands) {
        // From the top down; along the sides 0–3 and 1–2 of the tile.
        const between = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
        let k = 1;
        for (const [colour, share] of bands) {
          const next = Math.max(0, k - share);
          polygon(g, [between(top[0]!, top[3]!, next), between(top[1]!, top[2]!, next), between(top[1]!, top[2]!, k), between(top[0]!, top[3]!, k)]);
          g.fillStyle = colour;
          g.fill();
          k = next;
        }
      }
      const rim = this.unit > 4 && !look.isDim(x) ? rimOn(fill, colours.background) : null;
      if (rim) {
        polygon(g, top);
        g.strokeStyle = rim;
        g.lineWidth = Math.max(0.6, Math.min(2, this.unit * 0.07));
        g.stroke();
      }
      if (flat && this.unit > 20) this.#write(g, x, bands ?? [[fill, 1]], settings);
    }
    g.globalAlpha = 1;
    if (flat && settings.magic && this.unit > 3) this.#drawMagic(g, look);
    // Last, so that no neighbour covers the rims.
    for (const x of this.#order) {
      const top = this.#polygons.get(x);
      if (top && look.isMarked(x)) drawMark(g, colours, top, this.unit);
    }
    if (!flat) {
      g.fillStyle = colours.muted;
      g.font = `13px ${FONT}`;
      g.fillText(settings.height === 'life' ? texts.heightLife : texts.heightValley, 16, 24);
    }
  }

  #write(g: CanvasRenderingContext2D, x: Nuclide, bands: Band[], { lang, primordial }: Settings): void {
    const [cx, cy] = this.centre(x);
    const s = this.unit;
    g.fillStyle = inkOn(bands[0]![0]);
    g.textAlign = 'center';
    g.font = `650 ${s * 0.34}px ${FONT}`;
    const detailed = s > 46;
    // Where only the upper half is black, the name keeps to it.
    const name = primordial && isPrimordial(x) && bands.length > 1 ? -0.06 : detailed ? 0 : 0.12;
    g.fillText(`${x.a}${x.symbol}`, cx, cy + s * name, s * 0.86);
    if (detailed) {
      g.fillStyle = inkOn(colourAt(bands, 0.72));
      g.font = `450 ${s * 0.155}px ${FONT}`;
      g.fillText(lifeOf(x, lang), cx, cy + s * 0.24, s * 0.86);
    }
    g.textAlign = 'left';
  }

  #drawAxes(g: CanvasRenderingContext2D, { colours, texts, names }: Look): void {
    g.fillStyle = colours.muted;
    // The element's symbol before each row.
    if (this.unit > 7.5) {
      const first = new Map<number, Nuclide>();
      for (const x of this.#chart.ground) if (x.n < (first.get(x.z)?.n ?? Infinity)) first.set(x.z, x);
      g.textAlign = 'right';
      g.font = `600 ${Math.min(18, this.unit * 0.8)}px ${FONT}`;
      for (const [z, { n, symbol }] of first) {
        const [x, y] = this.#project(n - 0.4, z + 0.22, 0);
        g.fillText(this.unit > 26 ? `${names[z]} ${z}` : symbol, x, y);
      }
      g.textAlign = 'left';
    }
    const { height, zoom } = this.#size;
    // Closer in, tiles lie where the axes are named.
    if (zoom > 1.2) return;
    g.font = `600 14px ${FONT}`;
    g.fillText(`${texts.neutronsAxis} →`, 40, height - 14);
    g.save();
    g.translate(22, height - 34);
    g.rotate(-Math.PI / 2);
    g.fillText(`${texts.protonsAxis} →`, 0, 0);
    g.restore();
  }

  #drawMagic(g: CanvasRenderingContext2D, { colours }: Look): void {
    g.strokeStyle = colours.text;
    g.fillStyle = colours.text;
    g.lineWidth = Math.max(1, Math.min(2, this.unit * 0.1));
    g.font = `600 12px ${FONT}`;
    for (const by of ['n', 'z'] as const) {
      const other = by === 'n' ? 'z' : 'n';
      for (const count of MAGIC) {
        const row = this.#chart.ground.filter((x) => x[by] === count).map((x) => x[other]);
        if (!row.length || (by === 'z' && count > 82)) continue;
        const [low, high] = [Math.min(...row) - 1.5, Math.max(...row) + 2.5];
        const at = (along: number, side: number) => (by === 'n' ? this.#project(count + side, along, 0) : this.#project(along, count + side, 0));
        g.globalAlpha = 0.55;
        for (const side of [0, 1]) {
          g.beginPath();
          g.moveTo(...at(low, side));
          g.lineTo(...at(high, side));
          g.stroke();
        }
        g.globalAlpha = 0.9;
        const [x, y] = at(by === 'n' ? low : high, 0.5);
        g.textAlign = by === 'n' ? 'center' : 'left';
        g.fillText(String(count), by === 'n' ? x : x + 5, by === 'n' ? y + 13 : y + 4);
      }
    }
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }

  corners({ z, n }: Nuclide): Point[] {
    return this.#polygons.get(this.#chart.at(z, n)[0]!) ?? [];
  }

  glow(nuclide: Nuclide): { at: Point; size: number } {
    return { at: this.centre(nuclide), size: Math.max(60, this.unit * 3) };
  }

  centre({ n, z, level }: Nuclide): Point {
    const ground = this.#chart.at(z, n)[0]!;
    // An isomer sits in the corner of its ground state's tile.
    const aside = level ? 0.3 : 0;
    return this.#project(n + 0.5 + aside, z + 0.5 + aside, this.#raised.get(ground) ?? 0);
  }

  hit(x: number, y: number): Nuclide | null {
    for (let i = this.#order.length - 1; i >= 0; i--) {
      const drawn = this.#polygons.get(this.#order[i]!);
      if (!drawn) continue;
      // The space around a small tile belongs to it too.
      const points = this.#gaps.get(this.#order[i]!)! > 0.05 ? this.#top(this.#order[i]!, 0.02, this.#raised.get(this.#order[i]!)!) : drawn;
      if (isInside(points, x, y)) return this.#order[i]!;
      if (this.#tilt < 0.01 || points.every(([px]) => px < x) || points.every(([px]) => px > x)) continue;
      // A pillar's sides belong to it as well.
      const ground = this.#top(this.#order[i]!, 0.05, 0);
      if ([0, 1, 2, 3].some((a) => isInside([points[a]!, points[(a + 1) % 4]!, ground[(a + 1) % 4]!, ground[a]!], x, y))) return this.#order[i]!;
    }
    return null;
  }

  neighbour({ n, z }: Nuclide, dx: number, dy: number): Nuclide | null {
    for (let step = 1; step < 12; step++) {
      const next = this.#chart.at(z + dy * step, n + dx * step)[0];
      if (next) return next;
    }
    return null;
  }
}
