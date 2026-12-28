import type { Nuclide } from '../model/nuclide.ts';

export interface Cell {
  char: string;
  /** What the character stands for; none for labels. */
  nuclide?: Nuclide;
  /** It stands for the whole element, as in the periodic table. */
  isElement?: boolean;
}

/** Characters in rows and columns, as on a terminal. */
export class Grid {
  readonly rows: Cell[][] = [];
  width = 0;

  put(row: number, column: number, text: string, about: Omit<Cell, 'char'> = {}): void {
    while (this.rows.length <= row) this.rows.push([]);
    const line = this.rows[row]!;
    while (line.length < column) line.push({ char: ' ' });
    [...text].forEach((char, i) => (line[column + i] = { char, ...about }));
    this.width = Math.max(this.width, line.length);
  }

  isFree(row: number, column: number): boolean {
    return (this.rows[row]?.[column]?.char ?? ' ') === ' ';
  }

  /** As text, without blanks at the ends of the lines. */
  toString(): string {
    return this.rows.map((line) => line.map(({ char }) => char).join('').trimEnd()).join('\n');
  }
}
