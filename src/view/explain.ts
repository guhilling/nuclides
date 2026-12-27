import type { Texts } from '../content/texts.ts';
import { daughterOf } from '../model/decay.ts';
import { formatShare, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { emits, nameOf } from './details.ts';
import { burstSize, chainCurve, routeCurve, type Focus } from './overlay.ts';
import type { Arrow, Point, Scene } from './scene.ts';

/** A kind of decay in words: "Alpha, 36 %: emits a helium nucleus …". */
export function explain(mode: string, share: number, assumed: boolean, texts: Texts, lang: Lang): string {
  const part = assumed && share > 0.99 ? '' : ` (${assumed ? '≈ ' : ''}${formatShare(share * 100, lang)})`;
  return `${nameOf(mode, texts)}${part}: ${emits(mode, texts)}`;
}

/** What the sign at this place of the map means: a star, an arrow or a line that is long enough to be told from the tiles. */
export function signAt(scene: Scene, focus: Focus, arrows: Arrow[], reaction: string, texts: Texts, lang: Lang, [x, y]: Point): string | null {
  const near = ([a, b]: Point) => Math.hypot(a - x, b - y);
  const ends = [focus.nuclide, ...focus.flow.nuclides, ...arrows.flatMap(({ from, to }) => [from, to])];
  // The nuclides themselves come first.
  if (ends.some((end) => near(scene.centre(end)) < Math.max(5, Math.min(10, scene.unit * 0.42)))) return null;
  const { flow } = focus;
  const star = flow.edges.find(({ from, to, mode }) => !to && !daughterOf(from, mode) && near(scene.centre(from)) < burstSize(scene.unit));
  if (star) return `${star.from.id} · ${explain(star.mode, star.share, star.assumed, texts, lang)}`;
  const isOn = (curve: { at(t: number): Point }, from: Nuclide, to: Nuclide) => {
    const [a, b] = [scene.centre(from), scene.centre(to)];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 40) return false;
    return Array.from({ length: 41 }, (_, i) => curve.at(i / 40)).some((point, i, all) => i > 0 && distance([x, y], all[i - 1]!, point) < 5);
  };
  const arrow = arrows.find(({ from, to, done }) => done > 0 && isOn(routeCurve(scene, from, to), from, to));
  if (arrow) return `${arrow.from.id} → ${arrow.to.id}: ${arrow.isDecay ? texts.routeDecay : reaction}`;
  const edge = [...flow.edges].sort((a, b) => b.probability - a.probability).find(({ from, to }) => to && isOn(chainCurve(scene, from, to), from, to));
  return edge ? `${edge.from.id} → ${edge.to!.id} · ${explain(edge.mode, edge.share, edge.assumed, texts, lang)}` : null;
}

/** From a point to the line between two others. */
function distance([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
}
