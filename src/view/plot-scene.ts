import type { Chart } from '../model/chart.ts';
import { formatShare, lifeOf } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { ENERGIES, STABLE, ticks, WHOLE, type Properties, type Property } from '../model/properties.ts';
import { MARKS } from './amounts-chart.ts';
import { MAGIC } from './chart-scene.ts';
import { drawMark, mix, rimOn } from './colours.ts';
import { FAINT, FONT, MINOR, SMALL, type Camera, type Look, type Point, type Scene } from './scene.ts';

type Range = [low: number, high: number];
/** The edges of the flat plot on the screen. */
type Frame = Record<'left' | 'right' | 'top' | 'bottom', number>;

/** Half-lives below the shortest and above the longest one named for the amounts. */
const LIVES: readonly (readonly [number, string, string])[] = MARKS;

/** How the plot stands with bars until someone turns it: from the side, and only a little from above, as it is wide and low. */
export const TURNED = { yaw: 0.5, pitch: 0.2 };

/** A number as people write it on an axis. */
const decimal = (value: number, lang: string, digits?: number) =>
  value.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB', { maximumFractionDigits: digits ?? 4, minimumFractionDigits: digits ?? 0, useGrouping: false }).replace('-', '−');

export const isEnergy = (property: Property) => property === 'binding' || ENERGIES.includes(property);

/** A value in words, such as "8,79 MeV"; `null` where it is not known. */
export function valueOf(property: Property, nuclide: Nuclide, properties: Properties, lang: Look['settings']['lang']): string | null {
  const value = properties.value(property, nuclide);
  if (value === null) return null;
  if (property === 'life') return lifeOf(nuclide, lang);
  if (property === 'abundance') return formatShare(value, lang);
  return isEnergy(property) ? `${decimal(value, lang, 2)}\u00a0MeV` : String(value);
}

/**
 * Any two properties against each other, each nuclide a point. With bars, the plot stands in space, and some nuclides
 * have a bar across it: its length to the front shows a third property, that to the back a fourth.
 */
export class PlotScene implements Scene {
  readonly bend = 0;
  unit = 5;
  /** What the choice of axes covers at the top of the map. */
  top = 0;
  #chart: Chart;
  #properties: Properties;
  #settings!: Look['settings'];
  /** Where each nuclide is on the plane, in pixels from its middle, and how far its bar reaches. */
  #places = new Map<Nuclide, { x: number; y: number; at: Point; front: number; back: number; size: number }>();
  #order: Nuclide[] = [];
  /** With bars, those that have one: the axes and the bars' scale are theirs. */
  #barred: Nuclide[] | null = null;
  #ranges: Record<'x' | 'y', Range> = { x: [0, 1], y: [0, 1] };
  #plane = { width: 1, height: 1, depth: 1 };
  #middle: Point = [0, 0];
  #camera!: Camera;
  #size = { width: 0, height: 0 };
  #turn = { cos: 1, sin: 0, flat: 1, rise: 0, scale: 1 };

  constructor(chart: Chart, properties: Properties) {
    this.#chart = chart;
    this.#properties = properties;
  }

  /** From the lowest to the highest value; what counts from zero begins there. */
  #rangeOf(property: Property): Range {
    const shown = this.#barred ?? this.#chart.ground.filter((x) => x.year !== null || this.#settings.predicted);
    const values = shown.map((x) => this.#properties.value(property, x)).filter((x) => x !== null);
    const [low, high] = [values.reduce((a, b) => Math.min(a, b), Infinity), values.reduce((a, b) => Math.max(a, b), -Infinity)];
    if (low > high) return [0, 1];
    return [property === 'life' || property === 'year' ? low : Math.min(0, low), high];
  }

  /** The part of an axis that is shown: all of it, or with bars only what these need, with a little room around. */
  #spanOf(property: Property): Range {
    if (!this.#barred) return this.#rangeOf(property);
    const values = this.#barred.map((x) => this.#properties.value(property, x)).filter((x) => x !== null);
    if (!values.length) return [0, 1];
    const [low, high] = [Math.min(...values), Math.max(...values)];
    const room = (high - low) * 0.06 || 1;
    return [low - room, high + room];
  }

  /** From the middle of the plane to the screen: across, up, and out of the plane towards the front. */
  #project(x: number, y: number, depth = 0): Point {
    const { cos, sin, flat, rise, scale } = this.#turn;
    const across = x * cos + depth * sin;
    const near = depth * cos - x * sin;
    const up = y * flat - near * rise;
    const { zoom, x: dx, y: dy } = this.#camera;
    const { width, height } = this.#size;
    const [px, py] = [this.#middle[0] + across * scale, this.#middle[1] - up * scale];
    return [width / 2 + (px - width / 2) * zoom + dx, height / 2 + (py - height / 2) * zoom + dy];
  }

  layout(width: number, height: number, camera: Camera, look: Look): void {
    const { settings } = look;
    this.#settings = settings;
    this.#camera = camera;
    this.#size = { width, height };
    const { bars } = settings;
    const [left, right, top, bottom] = [bars ? 104 : width < 500 ? 46 : 74, 62, this.top + (bars ? 34 : 32), 48];
    const room = { width: Math.max(20, width - left - right), height: Math.max(20, height - top - bottom) };
    const { tilt } = camera;
    // As large as it can be when it is turned as at the beginning; the axes have no measure in common that would ask for a shape.
    const depth = Math.min(room.width, room.height) * 0.45;
    const [side, above] = [TURNED.yaw * tilt, TURNED.pitch * tilt];
    const wide = (room.width - 2 * depth * tilt * Math.sin(side)) / Math.cos(side);
    const high = (room.height - (2 * depth * tilt * Math.cos(side) + wide * Math.sin(side)) * Math.sin(above)) / Math.cos(above);
    const plane = { width: wide, height: Math.max(room.height * 0.35, high), depth };
    this.#plane = plane;
    this.#middle = [left + room.width / 2, top + room.height / 2];
    const [yaw, pitch] = [camera.yaw * tilt, camera.pitch * tilt];
    const [cos, sin, flat, rise] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    // Turned, the whole box has to fit where the plane alone did.
    const across = plane.width * Math.abs(cos) + 2 * plane.depth * tilt * Math.abs(sin);
    const up = plane.height * flat + (2 * plane.depth * tilt * Math.abs(cos) + plane.width * Math.abs(sin)) * Math.abs(rise);
    this.#turn = { cos, sin, flat, rise, scale: Math.min(1, room.width / across, room.height / up) };
    // Points hardly grow with the zoom, so that those close together come apart.
    this.unit = Math.max(2.6, Math.min(4, width / 280)) * camera.zoom ** 0.15;

    this.#barred = settings.bars ? this.#chart.ground.filter((x) => look.hasBar(x) && look.opacity(x) > FAINT) : null;
    this.#ranges = { x: this.#spanOf(settings.plotX), y: this.#spanOf(settings.plotY) };
    const place = (value: number, [low, high]: Range, length: number) => ((value - low) / (high - low || 1) - 0.5) * length;
    const lengths = this.#lengths();
    this.#places.clear();
    for (const nuclide of this.#chart.ground) {
      if (!look.opacity(nuclide)) continue;
      const [vx, vy] = [this.#properties.value(settings.plotX, nuclide), this.#properties.value(settings.plotY, nuclide)];
      if (vx === null || vy === null) continue;
      const [x, y] = [place(vx, this.#ranges.x, plane.width), place(vy, this.#ranges.y, plane.height)];
      if (Math.abs(x) > plane.width / 2 + 0.5 || Math.abs(y) > plane.height / 2 + 0.5) continue;
      const hasBar = settings.bars && look.hasBar(nuclide);
      const [front, back] = hasBar ? lengths(nuclide) : [0, 0];
      const size = look.isMinor(nuclide) ? MINOR : look.isOutside(nuclide) ? SMALL : hasBar || look.isMarked(nuclide) ? 1.35 : settings.bars ? 0.7 : 1;
      this.#places.set(nuclide, { x, y, at: this.#project(x, y), front: front * plane.depth * tilt, back: back * plane.depth * tilt, size });
    }
    // What is asked for lies on top; in space, what is nearer.
    const rank = (x: Nuclide) => (look.isDim(x) || (look.isOutside(x) && !look.isMinor(x)) ? 0 : look.hasBar(x) ? 2 : 1);
    this.#order = [...this.#places.keys()].sort((a, b) => rank(a) - rank(b) || (tilt ? this.#places.get(b)!.x * Math.sign(sin) - this.#places.get(a)!.x * Math.sign(sin) : 0));
  }

  /** How long the parts of a bar are, from 0 to 1. Energies share one scale, so that they can be compared. */
  #lengths(): (nuclide: Nuclide) => Range {
    const { plotFront, plotBack } = this.#settings;
    const chosen = plotBack === 'none' ? [plotFront] : [plotFront, plotBack];
    const scales = new Map(chosen.map((property) => [property, this.scaleOf(property)]));
    const share = (property: Property, nuclide: Nuclide) => {
      const value = this.#properties.value(property, nuclide);
      const [low, high] = scales.get(property)!;
      return value === null ? 0 : (value - low) / (high - low);
    };
    return (nuclide) => {
      const front = share(plotFront, nuclide);
      // A single one goes both ways: what is below zero points to the back.
      if (plotBack === 'none') return [Math.max(0, front), Math.max(0, -front)];
      return [Math.max(0, front), Math.max(0, share(plotBack, nuclide))];
    };
  }

  /** What the beginning and the end of a bar stand for. */
  scaleOf(property: Property): Range {
    const { plotFront, plotBack } = this.#settings;
    const shared = ENERGIES.includes(property) ? [plotFront, plotBack].filter((x): x is Property => x !== 'none' && ENERGIES.includes(x)) : [property];
    const ranges = shared.map((x) => this.#rangeOf(x));
    const isRelative = property === 'life' || property === 'year';
    const reach = Math.max(...ranges.flatMap(([low, high]) => (plotBack === 'none' && !isRelative ? [high, -low] : [high])));
    return [isRelative ? ranges[0]![0] : 0, reach];
  }

  draw(g: CanvasRenderingContext2D, look: Look): void {
    const isFlat = this.#camera.tilt < 0.01;
    const box = this.#frame();
    g.save();
    if (isFlat) {
      g.beginPath();
      g.rect(box.left - 8, box.top - 8, box.right - box.left + 16, box.bottom - box.top + 16);
      g.clip();
    }
    if (isFlat) this.#drawMagic(g, look, box);
    else this.#drawPlane(g, look);
    if (!isFlat) for (const x of this.#order) this.#drawBar(g, look, x, 'back');
    for (const x of this.#order) {
      const { at: [px, py], size } = this.#places.get(x)!;
      const s = this.unit * size;
      const fill = look.fill(x);
      // With bars, everything else is only there to compare.
      g.globalAlpha = look.opacity(x) * (this.#barred && !look.hasBar(x) ? 0.4 : 1);
      g.fillStyle = fill;
      g.beginPath();
      g.arc(px, py, s / 2, 0, 2 * Math.PI);
      g.fill();
      const rim = look.isDim(x) ? null : rimOn(fill, look.colours.background);
      if (rim) {
        g.strokeStyle = rim;
        g.lineWidth = 0.8;
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    if (!isFlat) for (const x of this.#order) this.#drawBar(g, look, x, 'front');
    for (const x of this.#order) if (look.isMarked(x)) drawMark(g, look.colours, this.corners(x), this.unit);
    g.restore();
    if (isFlat) this.#drawAxes(g, look);
    else this.#drawScales(g, look);
  }

  /** Where the flat plot is seen. */
  #frame(): Frame {
    const [x, y] = this.#middle;
    const { width, height } = this.#plane;
    return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
  }

  /** Zoomed in, the flat plot ends at its axes. */
  shows([x, y]: Point): boolean {
    const { left, right, top, bottom } = this.#frame();
    return this.#camera.tilt >= 0.01 || (x >= left - 8 && x <= right + 8 && y >= top - 8 && y <= bottom + 8);
  }

  #drawBar(g: CanvasRenderingContext2D, { colours, fill, opacity, isDim }: Look, nuclide: Nuclide, side: 'front' | 'back'): void {
    const place = this.#places.get(nuclide)!;
    const length = place[side];
    if (length < 0.5 || opacity(nuclide) <= FAINT || isDim(nuclide)) return;
    const end = this.#project(place.x, place.y, side === 'front' ? length : -length);
    const width = Math.max(2.5, this.unit * 1.1);
    const colour = side === 'front' ? fill(nuclide) : mix(fill(nuclide), colours.muted, 0.45);
    g.lineCap = 'butt';
    for (const [stroke, wide] of [[colours.background, width + 2], [colour, width]] as const) {
      g.strokeStyle = stroke;
      g.lineWidth = wide;
      g.beginPath();
      g.moveTo(...place.at);
      g.lineTo(...end);
      g.stroke();
    }
  }

  /** The marks along an axis: where, and what to write. */
  #marks(property: Property, [low, high]: Range, room: number, spacing: number): [number, string][] {
    const { lang } = this.#settings;
    if (property !== 'life') {
      return ticks(low, high, room / spacing, WHOLE.includes(property)).map((x) => [x, decimal(x, lang)]);
    }
    let last = -Infinity;
    const scale = room / (high - low);
    const lives = LIVES.map(([seconds, de, en]): [number, string] => [Math.log10(seconds), lang === 'de' ? de : en]).filter(([x]) => {
      const isFree = x >= low && x <= high && (x - last) * scale >= spacing && (STABLE - x) * scale >= spacing;
      if (isFree) last = x;
      return isFree;
    });
    return STABLE >= low && STABLE <= high ? [...lives, [STABLE, lang === 'de' ? 'stabil' : 'stable']] : lives;
  }

  #name = (property: Property, { texts }: Look) => texts.plot.properties[property] + (isEnergy(property) ? ' (MeV)' : property === 'abundance' ? ' (%)' : '');

  /** The flat plot's axes: what they are called, and what is written where, in pixels. */
  scales(look: Look): { frame: Frame } & Record<'x' | 'y', { name: string; marks: [at: number, text: string][] }> {
    const { settings } = look;
    const frame = this.#frame();
    const { left, right, top, bottom } = frame;
    const { zoom, x: dx, y: dy } = this.#camera;
    const { width, height } = this.#size;
    // From the screen back to the values, so that the marks fit however close one looks.
    const spanOf = (range: Range, length: number, from: number, to: number): Range => [from, to].map((p) => range[0] + (p / length + 0.5) * (range[1] - range[0])) as Range;
    const backX = (px: number) => (px - dx - width / 2) / zoom + width / 2 - this.#middle[0];
    const backY = (py: number) => this.#middle[1] - ((py - dy - height / 2) / zoom + height / 2);
    const spans = { x: spanOf(this.#ranges.x, this.#plane.width, backX(left), backX(right)), y: spanOf(this.#ranges.y, this.#plane.height, backY(bottom), backY(top)) };
    const at = (value: number, [low, high]: Range, from: number, to: number) => from + ((value - low) / (high - low)) * (to - from);
    return {
      frame,
      x: { name: this.#name(settings.plotX, look), marks: this.#marks(settings.plotX, spans.x, right - left, 78).map(([value, text]) => [at(value, spans.x, left, right), text]) },
      y: { name: this.#name(settings.plotY, look), marks: this.#marks(settings.plotY, spans.y, bottom - top, 34).map(([value, text]) => [at(value, spans.y, bottom, top), text]) },
    };
  }

  #drawAxes(g: CanvasRenderingContext2D, look: Look): void {
    const { colours } = look;
    const { frame: { left, right, top, bottom }, x: across, y: up } = this.scales(look);
    g.strokeStyle = g.fillStyle = colours.muted;
    g.lineWidth = 1;
    g.font = `13px ${FONT}`;
    g.beginPath();
    g.moveTo(left - 8, top - 8);
    g.lineTo(left - 8, bottom + 8);
    g.lineTo(right + 8, bottom + 8);
    g.stroke();
    g.textAlign = 'center';
    for (const [x, text] of across.marks) {
      g.fillRect(x - 0.5, bottom + 8, 1, 5);
      g.fillText(text, x, bottom + 26);
    }
    g.textAlign = 'right';
    for (const [y, text] of up.marks) {
      g.fillRect(left - 13, y - 0.5, 5, 1);
      g.fillText(text, left - 16, y + 4, left - 18);
    }
    g.fillStyle = colours.text;
    g.font = `600 14px ${FONT}`;
    g.fillText(`${across.name} →`, right, bottom + 43, right - left);
    g.textAlign = 'left';
    // Above, where it covers nothing and can be read without turning the head.
    g.lineWidth = 4;
    g.strokeStyle = colours.background;
    g.lineJoin = 'round';
    const name = `↑ ${up.name}`;
    g.strokeText(name, 14, top - 14);
    g.fillText(name, 14, top - 14);
  }

  #drawMagic(g: CanvasRenderingContext2D, { colours, settings }: Look, { left, right, top, bottom }: Frame): void {
    if (!settings.magic) return;
    g.strokeStyle = g.fillStyle = colours.muted;
    g.font = `600 12px ${FONT}`;
    g.lineWidth = 1;
    g.setLineDash([3, 4]);
    for (const [axis, property] of [['x', settings.plotX], ['y', settings.plotY]] as const) {
      if (property !== 'n' && property !== 'z') continue;
      const [low, high] = this.#ranges[axis];
      for (const count of MAGIC) {
        if (count > high) continue;
        const along = (count - low) / (high - low) - 0.5;
        const [x, y] = this.#project(along * this.#plane.width, along * this.#plane.height);
        g.beginPath();
        if (axis === 'x') {
          g.moveTo(x, top);
          g.lineTo(x, bottom + 8);
          g.fillText(String(count), x + 4, bottom + 2);
        } else {
          g.moveTo(left - 8, y);
          g.lineTo(right, y);
          g.fillText(String(count), right - 18, y - 4);
        }
        g.stroke();
      }
    }
    g.setLineDash([]);
  }

  /** The plane the points lie on, once it is turned. */
  #drawPlane(g: CanvasRenderingContext2D, { colours }: Look): void {
    const [w, h] = [this.#plane.width / 2, this.#plane.height / 2];
    g.beginPath();
    for (const point of [[-w, -h], [w, -h], [w, h], [-w, h]] as const) g.lineTo(...this.#project(...point));
    g.closePath();
    g.globalAlpha = 0.35;
    g.fillStyle = colours.surface;
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = colours.muted;
    g.lineWidth = 1;
    g.stroke();
  }

  #drawScales(g: CanvasRenderingContext2D, look: Look): void {
    const { colours, settings, texts } = look;
    const [w, h, d] = [this.#plane.width / 2, this.#plane.height / 2, this.#plane.depth * this.#camera.tilt];
    const write = (text: string, [x, y]: Point, align: CanvasTextAlign, isName = false) => {
      g.font = `${isName ? 600 : 400} ${isName ? 14 : 13}px ${FONT}`;
      g.textAlign = align;
      g.lineWidth = 4;
      g.lineJoin = 'round';
      g.strokeStyle = colours.background;
      g.strokeText(text, x, y);
      g.fillStyle = isName ? colours.text : colours.muted;
      g.fillText(text, x, y);
    };
    const place = (value: number, [low, high]: Range) => (value - low) / (high - low) - 0.5;
    for (const [value, text] of this.#marks(settings.plotX, this.#ranges.x, 2 * w * this.#turn.cos, 90)) {
      const [x, y] = this.#project(place(value, this.#ranges.x) * 2 * w, -h);
      write(text, [x, y + 16], 'center');
    }
    for (const [value, text] of this.#marks(settings.plotY, this.#ranges.y, 2 * h, 30)) {
      const [x, y] = this.#project(-w, place(value, this.#ranges.y) * 2 * h);
      write(text, [x - 7, y + 4], 'right');
    }
    // The bars' own scale, at the foot of the plane.
    const [from, to] = [this.#project(-w, -h, -d), this.#project(-w, -h, d)];
    g.strokeStyle = colours.text;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(...from);
    g.lineTo(...to);
    g.stroke();
    const end = (property: Property) => {
      const [, high] = this.scaleOf(property);
      return property === 'life' ? texts.stable : `${decimal(high, settings.lang, isEnergy(property) ? 1 : 0)}${isEnergy(property) ? ' MeV' : property === 'abundance' ? ' %' : ''}`;
    };
    const back = settings.plotBack === 'none' ? settings.plotFront : settings.plotBack;
    // What they stand for is chosen above, under the same names.
    write(`${texts.plot.front}: ${end(settings.plotFront)}`, [to[0] + 6, to[1] + 14], 'left', true);
    write(`${texts.plot.back}:`, [from[0] - 8, from[1] - 6], 'right', true);
    write((settings.plotBack === 'none' ? '−' : '') + end(back), [from[0] - 8, from[1] + 12], 'right', true);
    const right = this.#project(w, -h);
    write(`${this.#name(settings.plotX, look)} →`, [Math.min(this.#size.width - 60, right[0]), right[1] + 38], 'right', true);
    write(`↑ ${this.#name(settings.plotY, look)}`, [16, this.top + 18], 'left', true);
  }

  #placeOf = ({ z, n }: Nuclide) => this.#places.get(this.#chart.at(z, n)[0]!);

  /** Whether what the axes show is known of this nuclide. */
  has = (nuclide: Nuclide): boolean => this.#placeOf(nuclide) !== undefined;

  corners(nuclide: Nuclide): Point[] {
    const place = this.#placeOf(nuclide);
    if (!place) return [];
    const { at: [x, y], size } = place;
    const half = Math.max(4, (this.unit * size) / 2);
    return [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]];
  }

  /** What has no place is nowhere: nothing is drawn there. */
  centre(nuclide: Nuclide): Point {
    return this.#placeOf(nuclide)?.at ?? [NaN, NaN];
  }

  glow(nuclide: Nuclide): { at: Point; size: number } {
    const at = this.centre(nuclide);
    return { at, size: this.has(nuclide) && this.shows(at) && !this.#barred ? Math.max(45, this.unit * 3) : 0 };
  }

  hit(x: number, y: number, isFinger = false): Nuclide | null {
    let [nearest, least] = [null as Nuclide | null, Math.max(isFinger ? 20 : 7, this.unit * 0.8)];
    for (const [nuclide, { at, size }] of this.#places) {
      const distance = Math.hypot(at[0] - x, at[1] - y) / size;
      if (distance < least && this.shows(at)) [nearest, least] = [nuclide, distance];
    }
    if (nearest || !this.#settings?.bars) return nearest;
    // The bars, the nearest first.
    for (const nuclide of [...this.#order].reverse()) {
      const place = this.#places.get(nuclide)!;
      if (!place.front && !place.back) continue;
      const [a, b] = [this.#project(place.x, place.y, -place.back), this.#project(place.x, place.y, place.front)];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) < Math.max(4, this.unit * 0.5)) return nuclide;
    }
    return null;
  }

  /** The same steps as on the chart: neighbours in the plot are too close together to be told apart. */
  neighbour({ n, z }: Nuclide, dx: number, dy: number): Nuclide | null {
    for (let step = 1; step < 12; step++) {
      const next = this.#chart.at(z + dy * step, n + dx * step)[0];
      if (next) return next;
    }
    return null;
  }

  caption(nuclide: Nuclide, { settings }: Look): string {
    const shown: Property[] = [settings.plotY, settings.plotX];
    if (settings.bars) shown.push(settings.plotFront, ...(settings.plotBack === 'none' ? [] : [settings.plotBack]));
    // Its name says those already.
    const told = [...new Set(shown)].filter((x) => !['a', 'n', 'z'].includes(x)).map((x) => valueOf(x, nuclide, this.#properties, settings.lang)).filter((x) => x !== null);
    return [nuclide.id, ...told].join(' · ');
  }
}
