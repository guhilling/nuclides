import type { Nuclide } from '../model/nuclide.ts';
import type { Settings } from '../settings.ts';
import type { Texts } from '../content/texts.ts';
import type { Band, Colours } from './colours.ts';

export const FAINT = 0.45;
/** How much of its colour keeps what a filter leaves out. */
export const BEHIND = 0.65;
/** The size of what is outside the chosen area. */
export const SMALL = 0.58;
/** The size of what belongs to a decay chain through the area, but not to the area. */
export const MINOR = 0.78;

/** A step on the way through an area. */
export interface Arrow {
  from: Nuclide;
  to: Nuclide;
  isDecay: boolean;
  /** How far it is drawn, from 0 to 1. */
  done: number;
  /** Not what the tour is about at the moment. */
  isAside: boolean;
}

export type Point = [x: number, y: number];

/** How each nuclide looks at the moment; the same for all scenes. */
export interface Look {
  colours: Colours;
  settings: Settings;
  texts: Texts;
  fill(nuclide: Nuclide): string;
  /** The parts of its tile from the top down; `null` where it has one colour only. */
  bands(nuclide: Nuclide): Band[] | null;
  /** Black or white, to write on the tile's colour. */
  ink(nuclide: Nuclide): string;
  /** Not what is asked for at the moment: drawn flat, in a weaker colour, or in grey before its discovery. */
  isDim(nuclide: Nuclide): boolean;
  /** Not in the chosen area: drawn small and in grey, so that the area has more room. */
  isOutside(nuclide: Nuclide): boolean;
  /** Not in the area, but in the decay chain of the chosen nuclide: small, in its own colour. */
  isMinor(nuclide: Nuclide): boolean;
  /** One of the few in the chosen area: gets a rim. */
  isMarked(nuclide: Nuclide): boolean;
  /** From 0 (not there) to 1; `FAINT` is not discovered yet. */
  opacity(nuclide: Nuclide): number;
  names: string[];
  /** In the plot: stands out, and has a bar if there are any. */
  hasBar(nuclide: Nuclide): boolean;
}

export interface Camera {
  zoom: number;
  x: number;
  y: number;
  /** In radians: turned around the vertical axis, and leaning back. */
  yaw: number;
  pitch: number;
  /** 0 is flat, 1 fully three-dimensional; in between while one turns into the other. */
  tilt: number;
}

export const START: Camera = { zoom: 1, x: 0, y: 0, yaw: 0.12, pitch: 0.68, tilt: 0 };

/** A way to arrange all nuclides on the screen. */
export interface Scene {
  /** Works out where everything is. Comes before any other call when size, camera or look have changed. */
  layout(width: number, height: number, camera: Camera, look: Look): void;
  draw(g: CanvasRenderingContext2D, look: Look): void;
  centre(nuclide: Nuclide): Point;
  /** Around its tile. */
  corners(nuclide: Nuclide): Point[];
  /** The middle and the size of what a glow around it should show behind. */
  glow(nuclide: Nuclide): { at: Point; size: number };
  /** The size of a tile in pixels. */
  readonly unit: number;
  /** How far lines between nuclides curve, as a part of their length. */
  readonly bend: number;
  hit(x: number, y: number, isFinger?: boolean): Nuclide | null;
  /** What the pointer is told about a nuclide, where that is more than its name. */
  caption?(nuclide: Nuclide, look: Look): string;
  /** Whether this place is in the part of the map where the scene is seen; without it, all of the map is. */
  shows?(at: Point): boolean;
  /** The nuclide next to this one on the screen. */
  neighbour(nuclide: Nuclide, dx: number, dy: number): Nuclide | null;
}

export function polygon(g: CanvasRenderingContext2D, points: Point[]): void {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

export function isInside(points: Point[], x: number, y: number): boolean {
  let inside = false;
  for (let a = 0, b = points.length - 1; a < points.length; b = a++) {
    const [p, q] = [points[a]!, points[b]!];
    if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) inside = !inside;
  }
  return inside;
}

export const FONT = "'Source Sans 3 Variable', system-ui, sans-serif";
