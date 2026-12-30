import type { Flow, FlowEdge } from '../model/chart.ts';
import { daughterOf, familyOf } from '../model/decay.ts';
import { lifeOf } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { TRAVEL } from '../model/playback.ts';
import { lifeScale } from '../model/scale.ts';
import { drawMark, mix } from './colours.ts';
import type { Player } from './player.ts';
import { FONT, type Arrow, type Look, type Point, type Scene } from './scene.ts';

/** From one point to another in a gentle curve: to the right above, to the left below. */
class Curve {
  readonly #from: Point;
  readonly #by: Point;
  readonly #to: Point;

  constructor(from: Point, to: Point, bend: number) {
    this.#from = from;
    this.#to = to;
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    this.#by = [(from[0] + to[0]) / 2 + dy * bend, (from[1] + to[1]) / 2 - dx * bend];
  }

  at(t: number): Point {
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [0, 1].map((i) => a * this.#from[i]! + b * this.#by[i]! + c * this.#to[i]!) as Point;
  }

  /** The first part of the way, up to `t`. */
  trace(g: CanvasRenderingContext2D, t = 1): void {
    g.beginPath();
    g.moveTo(...this.#from);
    const by = [0, 1].map((i) => this.#from[i]! + (this.#by[i]! - this.#from[i]!) * t) as Point;
    g.quadraticCurveTo(...by, ...this.at(t));
  }
}

export const chainCurve = (scene: Scene, from: Nuclide, to: Nuclide): Curve => new Curve(scene.centre(from), scene.centre(to), scene.bend);

/** Long arrows are flat, so that they stay on the map. */
export function routeCurve(scene: Scene, from: Nuclide, to: Nuclide): Curve {
  const [a, b] = [scene.centre(from), scene.centre(to)];
  return new Curve(a, b, Math.min(scene.bend || 0.12, 70 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)));
}

/** Where the decays of a nuclide end, those that only a trace leads to left out. */
export const goalsOf = ({ flow, isInto }: Focus): Nuclide[] =>
  isInto ? [] : flow.nuclides.filter((x) => flow.edges.length > 0 && flow.reached.get(x)! > 0.02 && !flow.edges.some(({ from }) => from === x));

/** One of the two is told by the line's width, the other by how saturated its colour is. */
export function lineStyle({ from, mode, probability }: FlowEdge, { settings, colours }: Look, widest: number): { width: number; colour: string } {
  const life = lifeScale(from) / 0.92;
  const [width, strength] =
    settings.width === 'share' ? [Math.sqrt(probability), 1 - 0.65 * life] : [0.15 + 0.85 * life, 0.2 + 0.8 * Math.sqrt(probability)];
  const full = settings.line === 'mode' ? colours.family[familyOf(mode)] : colours.accent;
  return { width: Math.max(1.2, widest * width), colour: mix(full, colours.unknown, strength) };
}

export interface Focus {
  nuclide: Nuclide;
  flow: Flow;
  /** The flow leads to the nuclide, not away from it: it does not decay, and this is where it comes from. */
  isInto: boolean;
}

/** A glow behind the tiles, so that it covers none of the neighbours: it shines through the gaps and over the background. */
export function drawGlow(g: CanvasRenderingContext2D, scene: Scene, nuclide: Nuclide, colour: string): void {
  const { at: [x, y], size } = scene.glow(nuclide);
  // No room for a map, no glow.
  if (size <= 0) return;
  const light = g.createRadialGradient(x, y, 0, x, y, size);
  // An S-curve, level at both ends: neither the bright middle nor the rim of the glow shows an edge.
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const strength = 1 - t ** 3 * (t * (6 * t - 15) + 10);
    light.addColorStop(t, colour + Math.round(strength * 230).toString(16).padStart(2, '0'));
  }
  g.fillStyle = light;
  g.fillRect(x - size, y - size, 2 * size, 2 * size);
}

/** Says at once what the pointer is on; everything else waits until it rests. */
export function drawHint(g: CanvasRenderingContext2D, scene: Scene, nuclide: Nuclide, look: Look): void {
  drawMark(g, look.colours, scene.corners(nuclide), scene.unit);
  drawLabels(g, scene, [{ nuclide, text: scene.caption?.(nuclide, look) ?? nuclide.id, strong: true }], look);
}

/** The way through an area, as arrows: reactions in the colour of text, decays in that of the chains. */
export function drawRoute(g: CanvasRenderingContext2D, scene: Scene, arrows: Arrow[], { colours }: Look): void {
  g.lineCap = g.lineJoin = 'round';
  // What the tour is about lies on top.
  for (const { from, to, isDecay, done, isAside } of [...arrows].sort((a, b) => Number(b.isAside) - Number(a.isAside))) {
    if (!done) continue;
    const [a, b] = [scene.centre(from), scene.centre(to)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const curve = routeCurve(scene, from, to);
    const head = Math.min(length * 0.35, Math.max(6, Math.min(11, scene.unit * 0.3)));
    // Between the names of the two, but never less than a third of the way.
    const cut = Math.min(0.32, (scene.unit * 0.42) / length);
    const points = Array.from({ length: 25 }, (_, i) => curve.at(cut + (i / 24) * (1 - 2 * cut) * done));
    const [tip, before] = [points[24]!, points[21]!];
    const angle = Math.atan2(tip[1] - before[1], tip[0] - before[0]);
    const wings = [2.6, -2.6].map((turn): Point => [tip[0] + head * Math.cos(angle + turn), tip[1] + head * Math.sin(angle + turn)]);
    g.globalAlpha = isAside ? 0.3 : 1;
    for (const [colour, width] of [[colours.halo, 6], [isDecay ? colours.accent : colours.text, 2.4]] as const) {
      g.strokeStyle = g.fillStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      points.forEach((point) => g.lineTo(...point));
      g.stroke();
      g.beginPath();
      for (const point of [tip, ...wings]) g.lineTo(...point);
      g.closePath();
      g.lineWidth = width - 1.4;
      g.stroke();
      g.fill();
    }
    g.globalAlpha = 1;
  }
}

/** Draws the glowing decay chain over a scene, at rest or while it plays. */
export function drawOverlay(g: CanvasRenderingContext2D, scene: Scene, focus: Focus | null, look: Look, player: Player | null, selected: Nuclide): void {
  if (!focus) return;
  const { colours, settings } = look;
  const { nuclide, flow, isInto } = focus;
  const goals = new Set(goalsOf(focus));
  const widest = Math.max(5, Math.min(13, scene.unit * 0.6));
  g.lineCap = g.lineJoin = 'round';
  const labels: { nuclide: Nuclide; text: string; strong: boolean }[] = [];

  const time = player?.time ?? Infinity;
  const flowing = settings.playback === 'flow' || !player;
  const timed = player?.schedule.edges ?? flow.edges.map((edge) => ({ edge, start: 0, end: 0 }));
  // The rare ways first, so that the main chain lies on top.
  const sorted = [...timed].sort((a, b) => a.edge.probability - b.edge.probability);
  for (const pass of ['halo', 'line'] as const) {
    for (const { edge, start, end } of sorted) {
      const done = flowing ? Math.max(0, Math.min(1, end > start ? (time - start) / (end - start) : 1)) : 1;
      // At rest, what leads to a nuclide is only hinted at.
      const isHint = isInto && !player;
      const { width, colour } = isHint ? { width: 2, colour: mix(colours.accent, colours.muted, 0.4 + 0.6 * edge.share) } : lineStyle(edge, look, widest);
      if (!edge.to) {
        if (pass === 'line' && done > 0 && !daughterOf(edge.from, edge.mode)) burst(g, scene.centre(edge.from), scene.unit, done, colours.family.fission);
        continue;
      }
      const curve = chainCurve(scene, edge.from, edge.to);
      if (pass === 'halo') {
        if (!done || (!flowing && player)) continue;
        g.globalAlpha = 0.8;
        g.strokeStyle = colours.halo;
        g.lineWidth = width + 3;
        curve.trace(g, done);
        g.stroke();
        g.globalAlpha = 1;
        continue;
      }
      if (done < 1 || !flowing) {
        g.globalAlpha = 0.35;
        g.strokeStyle = colours.muted;
        g.lineWidth = 1.2;
        curve.trace(g);
        g.stroke();
        g.globalAlpha = 1;
      }
      if (!done || (!flowing && player)) continue;
      g.save();
      if (isHint) g.setLineDash([5, 5]);
      else if (edge.probability > 0.3) {
        g.shadowColor = colour;
        g.shadowBlur = colours.dark ? 14 : 5;
      }
      g.strokeStyle = colour;
      g.lineWidth = width;
      curve.trace(g, done);
      g.stroke();
      g.restore();
      if (done < 1) light(g, curve.at(done), 4 + width * 0.6, look);
    }
  }

  // The first one last: an isomer lies almost on its ground state.
  for (const x of [...flow.nuclides].reverse()) {
    const arrival = player?.schedule.arrivals.get(x) ?? 0;
    if (flowing && time < arrival) continue;
    const share = flow.reached.get(x)!;
    const first = x === nuclide;
    const isGoal = goals.has(x);
    const size = Math.max(first || isGoal ? 5 : 2.5, Math.min(9, scene.unit * (first || isGoal ? 0.34 : 0.2)));
    const [cx, cy] = scene.centre(x);
    g.beginPath();
    g.arc(cx, cy, size, 0, 7);
    g.fillStyle = x === selected ? colours.chosen : isGoal ? colours.goal : first ? colours.accent : colours.halo;
    g.fill();
    g.strokeStyle = first || isGoal ? colours.halo : colours.accent;
    g.lineWidth = share > 0.3 ? 2 : 1;
    g.stroke();
    const waiting = player && flow.edges.some(({ from }) => from === x) ? 1 - (time - arrival) / player.schedule.dwell(x) : 0;
    if (player && flowing && waiting > 0 && waiting <= 1) {
      // The ring runs out while the nuclide waits, the slower the longer it lives.
      g.beginPath();
      g.arc(cx, cy, size + 6, -Math.PI / 2, -Math.PI / 2 + waiting * 2 * Math.PI);
      g.strokeStyle = colours.accent;
      g.lineWidth = 3.5;
      g.stroke();
      labels.push({ nuclide: x, text: `${x.id} · ${lifeOf(x, settings.lang)}`, strong: share > 0.3 });
    }
  }

  if (player && !flowing) drawSwarm(g, scene, player, look, labels);
  if (!player || (flowing && time >= player.schedule.length)) {
    labels.push({ nuclide, text: nuclide.id, strong: true });
    for (const end of flow.nuclides) {
      const share = flow.reached.get(end)!;
      if (end !== nuclide && (goals.has(end) || (isInto && !flow.edges.some(({ to }) => to === end)))) {
        labels.push({ nuclide: end, text: share > 0.995 ? end.id : `${end.id} · ${Math.round(share * 100)} %`, strong: !isInto });
      }
    }
  }
  drawLabels(g, scene, labels, look);
}

function light(g: CanvasRenderingContext2D, [x, y]: Point, size: number, { colours }: Look): void {
  g.save();
  g.shadowColor = colours.family.alpha;
  g.shadowBlur = 22;
  g.fillStyle = colours.dark ? '#ffffff' : colours.family.alpha;
  g.beginPath();
  g.arc(x, y, size, 0, 7);
  g.fill();
  g.restore();
  g.strokeStyle = colours.text;
  g.lineWidth = 1;
  g.stroke();
}

export const burstSize = (unit: number): number => Math.max(12, Math.min(34, unit * 1.6));

/** Fission: the nucleus flies apart. */
function burst(g: CanvasRenderingContext2D, [x, y]: Point, unit: number, done: number, colour: string): void {
  const reach = burstSize(unit) * done;
  g.strokeStyle = colour;
  g.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * 2 * Math.PI + 0.2;
    g.beginPath();
    g.moveTo(x + Math.cos(angle) * reach * 0.45, y + Math.sin(angle) * reach * 0.45);
    g.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    g.stroke();
  }
}

function drawSwarm(g: CanvasRenderingContext2D, scene: Scene, player: Player, look: Look, labels: { nuclide: Nuclide; text: string; strong: boolean }[]): void {
  const { colours } = look;
  const counts = new Map<Nuclide, number>();
  const spread = Math.max(7, Math.min(20, scene.unit * 0.9));
  player.atoms.forEach(({ stops }, i) => {
    let place = 0;
    while (stops[place + 1] && stops[place + 1]!.at - TRAVEL <= player.time) place++;
    const here = stops[place]!;
    const before = stops[place - 1];
    // Sunflower seeds: evenly spread, whatever their number.
    const angle = i * 2.39996;
    const radius = spread * Math.sqrt((i + 0.5) / player.atoms.length);
    const aside: Point = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (!here.nuclide) return;
    let [x, y] = scene.centre(here.nuclide);
    if (before?.nuclide && player.time < here.at) {
      const t = 1 - (here.at - player.time) / TRAVEL;
      [x, y] = new Curve(scene.centre(before.nuclide), [x, y], scene.bend).at(t);
    } else {
      counts.set(here.nuclide, (counts.get(here.nuclide) ?? 0) + 1);
    }
    g.beginPath();
    g.arc(x + aside[0], y + aside[1], 2.6, 0, 7);
    g.fillStyle = colours.accent;
    g.fill();
    g.strokeStyle = colours.halo;
    g.lineWidth = 0.8;
    g.stroke();
  });
  for (const [nuclide, count] of counts) labels.push({ nuclide, text: `${nuclide.id} × ${count}`, strong: count > 10 });
}

export function drawLabels(g: CanvasRenderingContext2D, scene: Scene, labels: { nuclide: Nuclide; text: string; strong: boolean }[], { colours }: Look): void {
  const taken: [number, number, number, number][] = [];
  const dpr = g.getTransform().a;
  const [width, height] = [g.canvas.width / dpr, g.canvas.height / dpr];
  for (const { nuclide, text, strong } of labels.sort((a, b) => Number(b.strong) - Number(a.strong))) {
    g.font = `${strong ? 650 : 500} ${strong ? 15 : 13}px ${FONT}`;
    const [w, h] = [g.measureText(text).width + 14, strong ? 24 : 21];
    const [cx, cy] = scene.centre(nuclide);
    if (scene.shows?.([cx, cy]) === false) continue;
    const off = 13 + Math.min(10, scene.unit * 0.4);
    const spots: Point[] = [[cx + off, cy - off - h], [cx - off - w, cy - off - h], [cx + off, cy + off], [cx - off - w, cy + off], [cx - w / 2, cy - off * 2 - h], [cx - w / 2, cy + off * 2]];
    const isFree = ([x, y]: Point) =>
      x > 2 && y > 2 && x + w < width - 2 && y + h < height - 2 && !taken.some(([a, b, c, d]) => x < a + c && x + w > a && y < b + d && y + h > b);
    // A minor label may be left out when there is no room, a major one may not.
    const spot = spots.find(isFree) ?? (strong ? [Math.max(2, Math.min(width - w - 2, spots[0]![0])), Math.max(2, spots[0]![1])] as Point : null);
    if (!spot) continue;
    taken.push([...spot, w, h]);
    g.globalAlpha = 0.92;
    g.fillStyle = colours.halo;
    g.beginPath();
    g.roundRect(...spot, w, h, h / 2);
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = colours.muted;
    g.lineWidth = 0.7;
    g.stroke();
    g.fillStyle = colours.text;
    g.fillText(text, spot[0] + 7, spot[1] + h * 0.7);
  }
}
