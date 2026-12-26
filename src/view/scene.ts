import type { Nuclide } from '../model/nuclide.ts';
import type { Settings } from '../settings.ts';
import type { Texts } from '../content/texts.ts';
import type { Band, Colours } from './colours.ts';

export type Point = [x: number, y: number];

/** How each nuclide looks at the moment; the same for all scenes. */
export interface Look {
  colours: Colours;
  settings: Settings;
  texts: Texts;
  fill(nuclide: Nuclide): string;
  bands(nuclide: Nuclide): Band[] | null;
  /** Black or white, to write on the tile's colour. */
  ink(nuclide: Nuclide): string;
  /** From 0 (not there) to 1. */
  opacity(nuclide: Nuclide): number;
  names: string[];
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
  /** The size of a tile in pixels. */
  readonly unit: number;
  /** How far lines between nuclides curve, as a part of their length. */
  readonly bend: number;
  hit(x: number, y: number): Nuclide | null;
  /** The nuclide next to this one on the screen. */
  neighbour(nuclide: Nuclide, dx: number, dy: number): Nuclide | null;
}

export function polygon(g: CanvasRenderingContext2D, points: Point[]): void {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

export const FONT = "'Source Sans 3 Variable', system-ui, sans-serif";
