import type { Chart } from '../model/chart.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { mainNuclide } from '../model/search.ts';
import { Grid, type Cell } from '../text/grid.ts';
import { chartGrid, putIsotopes, signFor, TABLE_HEIGHT, tableGrid } from '../text/maps.ts';
import { inkOn } from './colours.ts';
import type { PlotScene } from './plot-scene.ts';
import { FAINT, type Camera, type Look, type Point, type Scene } from './scene.ts';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
/** Of a character, as parts of the font's size. */
const [WIDE, HIGH] = [0.602, 1.15];
/** What is easy to read, in pixels. */
const READABLE = 14;
const MARGIN = 14;

/** The other views in characters, one size for all, as on a terminal: the periodic table, the chart and the plot. */
export class AsciiScene implements Scene {
  readonly bend = 0;
  unit = 1;
  selected!: Nuclide;
  /** What belongs to the chain of the chosen nuclide: underlined. */
  chain = new Set<string>();
  /** The element whose isotopes are listed below the table. */
  open: number | null = null;
  /** What the choice of axes covers at the top, and the line of keys at the bottom. */
  top = 0;
  bottom = 0;
  /** How far to zoom in until the characters are easy to read. */
  readable = 1;
  #chart: Chart;
  #scenes: Record<'table' | 'flat' | 'plot', Scene>;
  #mains: Nuclide[];
  #grid = new Grid();
  #places = new Map<string, Point>();
  #origin: Point = [0, 0];
  #cell = { width: 1, height: 1 };
  #view: 'table' | 'flat' | 'plot' = 'table';

  constructor(chart: Chart, scenes: { table: Scene; flat: Scene; plot: PlotScene }) {
    this.#chart = chart;
    this.#scenes = scenes;
    this.#mains = Array.from({ length: 119 }, (_, z) => mainNuclide(chart, z)!);
  }

  layout(width: number, height: number, camera: Camera, look: Look): void {
    const { settings } = look;
    this.#view = settings.view === 'table' || settings.view === 'plot' ? settings.view : 'flat';
    const sign = (x: Nuclide) => (look.opacity(x) <= FAINT ? '.' : signFor(x, this.#chart, settings.colour));
    const room = { width: width - 2 * MARGIN, height: height - this.top - this.bottom - 2 * MARGIN };
    const middle: Point = [width / 2, this.top + (height - this.top - this.bottom) / 2];
    if (this.#view === 'plot') this.#layoutPlot(width, height, camera, look, sign);
    else {
      this.#grid =
        this.#view === 'table'
          ? tableGrid(this.#mains, this.selected.z === 0)
          : chartGrid(this.#chart.ground.filter((x) => look.opacity(x) > 0), (x) => (x.z === this.selected.z && x.n === this.selected.n ? '@' : sign(x)), settings.magic);
      if (this.#view === 'table' && this.open !== null) {
        putIsotopes(this.#grid, `${this.#mains[this.open]!.symbol}  ${look.names[this.open]}`, this.#chart.ground.filter((x) => x.z === this.open && look.opacity(x) > 0), sign);
      }
      const rows = this.#view === 'table' ? TABLE_HEIGHT : this.#grid.rows.length;
      const fit = Math.max(1, Math.min(room.width / (this.#grid.width * WIDE), room.height / (rows * HIGH), 30));
      const size = fit * camera.zoom;
      this.readable = Math.max(1, READABLE / fit);
      this.#cell = { width: size * WIDE, height: size * HIGH };
      // As in the other views, everything grows around the middle of the map.
      const at = (from: number, all: number, move: number) => (from - all / 2) * camera.zoom + all / 2 + move;
      this.#origin = [at(middle[0] - (this.#grid.width * fit * WIDE) / 2, width, camera.x), at(middle[1] - (rows * fit * HIGH) / 2, height, camera.y)];
    }
    this.unit = this.#cell.width;
    this.#places.clear();
    this.#grid.rows.forEach((line, row) =>
      line.forEach(({ nuclide, isElement }, column) => {
        const at: Point = [this.#origin[0] + column * this.#cell.width, this.#origin[1] + row * this.#cell.height];
        // An isotope below the table counts rather than its element, and the first character rather than those after it.
        if (nuclide && !isElement && !this.#places.has(nuclide.id)) this.#places.set(nuclide.id, at);
        if (nuclide && isElement && !this.#places.has(nuclide.symbol)) this.#places.set(nuclide.symbol, at);
      }),
    );
  }

  /** The plot's own places and scales, moved to the nearest row and column. */
  #layoutPlot(width: number, height: number, camera: Camera, look: Look, sign: (x: Nuclide) => string): void {
    const plot = this.#scenes.plot as PlotScene;
    const size = READABLE;
    const cell = (this.#cell = { width: size * WIDE, height: size * HIGH });
    this.#origin = [0, this.top];
    this.readable = 1;
    const grid = (this.#grid = new Grid());
    plot.layout(width, height - this.bottom, { ...camera, tilt: 0 }, { ...look, settings: { ...look.settings, bars: false } });
    const place = ([x, y]: Point): [row: number, column: number] => [Math.round((y - this.#origin[1]) / cell.height - 0.5), Math.round(x / cell.width - 0.5)];
    const { frame, x, y } = plot.scales(look);
    const [bottom, left] = place([frame.left - 8, frame.bottom + 8]);
    const [top, right] = place([frame.right + 8, frame.top - 8]);
    for (const nuclide of this.#chart.ground) {
      if (!look.opacity(nuclide) || !plot.has(nuclide)) continue;
      const [row, column] = place(plot.centre(nuclide));
      if (row < top || row >= bottom || column <= left || column > right) continue;
      const known = grid.rows[row]?.[column]?.nuclide;
      // Of several in one place, the one that is asked for, or else the one that lasts longest, is seen.
      const rank = (a: Nuclide) => (a.z === this.selected.z && a.n === this.selected.n ? 1e40 : look.isDim(a) ? -1 : a.stable ? 1e39 : (a.halfLife?.seconds ?? 0));
      if (!known || rank(nuclide) > rank(known)) grid.put(row, column, rank(nuclide) === 1e40 ? '@' : sign(nuclide), { nuclide });
    }
    for (let row = top; row < bottom; row++) grid.put(row, left, '|');
    grid.put(bottom, left, `+${'-'.repeat(Math.max(0, right - left))}`);
    for (const [at, text] of y.marks) {
      const [row] = place([0, at]);
      if (row < top || row > bottom) continue;
      grid.put(row, left, '+');
      grid.put(row, Math.max(0, left - text.length - 1), text.slice(0, left - 1));
    }
    for (const [at, text] of x.marks) {
      const [, column] = place([at, 0]);
      if (column < left || column > right) continue;
      grid.put(bottom, column, '+');
      grid.put(bottom + 1, Math.max(0, column - Math.floor(text.length / 2)), text);
    }
    grid.put(Math.max(0, top - 1), 1, `^ ${y.name}`);
    grid.put(bottom + 2, Math.max(0, right - x.name.length - 2), `${x.name} >`);
  }

  #isSelected({ nuclide, isElement }: Cell): boolean {
    return nuclide !== undefined && nuclide.z === this.selected.z && (isElement || nuclide.n === this.selected.n);
  }

  draw(g: CanvasRenderingContext2D, look: Look): void {
    const { colours } = look;
    const { width, height } = this.#cell;
    const size = height / HIGH;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = `600 ${size}px ${MONO}`;
    this.#grid.rows.forEach((line, row) => {
      const y = this.#origin[1] + row * height;
      if (y < -height || y > g.canvas.height) return;
      line.forEach((cell, column) => {
        const { char, nuclide, isElement } = cell;
        if (char === ' ' && !nuclide) return;
        const x = this.#origin[0] + column * width;
        const isSelected = this.#isSelected(cell);
        const fill = !nuclide ? colours.muted : look.opacity(nuclide) <= FAINT && !isElement ? colours.muted : look.fill(nuclide);
        g.globalAlpha = nuclide ? Math.max(FAINT, look.opacity(nuclide)) : 1;
        g.fillStyle = isSelected ? colours.chosen : fill;
        if (isSelected) {
          g.globalAlpha = 1;
          g.fillRect(x, y, width + 0.5, height);
          g.fillStyle = inkOn(colours.chosen);
        } else if (nuclide && this.chain.has(isElement ? nuclide.symbol : `${nuclide.z},${nuclide.n}`)) {
          g.fillRect(x, y + height - Math.max(1, size * 0.1), width + 0.5, Math.max(1, size * 0.1));
        }
        if (char !== ' ') g.fillText(char, x, y + size * 0.9);
      });
    });
    g.globalAlpha = 1;
  }

  /** What is on the screen, and beyond its edges, as text. */
  text(): string {
    return `${this.#grid.toString()}\n`;
  }

  #place(nuclide: Nuclide): Point | undefined {
    const ground = this.#chart.at(nuclide.z, nuclide.n)[0]!;
    return this.#places.get(ground.id) ?? this.#places.get(ground.symbol);
  }

  corners(nuclide: Nuclide): Point[] {
    const [x, y] = this.#place(nuclide) ?? [NaN, NaN];
    const { width, height } = this.#cell;
    return [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
  }

  centre(nuclide: Nuclide): Point {
    const [x, y] = this.#place(nuclide) ?? [NaN, NaN];
    return [x + this.#cell.width / 2, y + this.#cell.height / 2];
  }

  glow(nuclide: Nuclide): { at: Point; size: number } {
    return { at: this.centre(nuclide), size: this.unit };
  }

  hit(x: number, y: number, isFinger = false): Nuclide | null {
    const row = Math.floor((y - this.#origin[1]) / this.#cell.height);
    const column = Math.floor((x - this.#origin[0]) / this.#cell.width);
    const at = (dx: number, dy: number) => this.#grid.rows[row + dy]?.[column + dx]?.nuclide ?? null;
    if (at(0, 0) || !(isFinger || this.#view === 'plot')) return at(0, 0);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (at(dx, dy)) return at(dx, dy);
    return null;
  }

  caption(nuclide: Nuclide, look: Look): string {
    return this.#scenes[this.#view].caption?.(nuclide, look) ?? nuclide.id;
  }

  /** In the table, each step goes to another element, as its isotopes are not beside it. */
  neighbour(nuclide: Nuclide, dx: number, dy: number): Nuclide | null {
    if (this.#view === 'table' && dx) return this.#mains[nuclide.z + dx] ?? null;
    return this.#scenes[this.#view].neighbour(nuclide, dx, dy);
  }
}
