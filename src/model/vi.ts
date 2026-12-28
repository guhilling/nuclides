/** What a key, or several in a row, ask for, as in vi. `count` is `null` where no number came before. */
export type Command =
  | { does: 'move'; by: [dx: number, dy: number]; count: number }
  | { does: 'element'; by: number }
  /** The first or last isotope, or with a number the element of that number. */
  | { does: 'isotope'; end: 'first' | 'last'; count: number | null }
  | { does: 'undo'; count: number }
  /** To the next isotope, or back. */
  | { does: 'mass'; by: number }
  | { does: 'search' | 'line' | 'help' | 'describe' | 'copy' };

const MOVES: Record<string, [number, number]> = { h: [-1, 0], j: [0, -1], k: [0, 1], l: [1, 0] };
/** As in vi's own, a number can be long; more than the chart is wide makes no sense. */
const MOST = 999;
/** A number or a "g" that nothing follows is forgotten, so that it does not surprise anyone later. */
const PATIENCE = 2000;

export class Keys {
  #count = '';
  #hasG = false;
  #last = -Infinity;

  /** `null`: not a key of vi, or a wrong one; 'more': the first part of something. */
  press(key: string, now: number): Command | 'more' | null {
    if (now - this.#last > PATIENCE) this.forget();
    this.#last = now;
    // A zero that does not end a number has its own meaning on the map.
    if (!this.#hasG && (/^[1-9]$/.test(key) || (key === '0' && this.#count))) {
      this.#count += key;
      return 'more';
    }
    const given = this.#count ? Math.min(MOST, Number(this.#count)) : null;
    const count = given ?? 1;
    const hadG = this.#hasG;
    if (key === 'g' && !hadG) {
      this.#hasG = true;
      return 'more';
    }
    this.forget();
    if (hadG) return key === 'g' ? { does: 'isotope', end: 'first', count: given } : null;
    if (Object.hasOwn(MOVES, key)) return { does: 'move', by: MOVES[key]!, count };
    switch (key) {
      case 'w': return { does: 'element', by: count };
      case 'b': return { does: 'element', by: -count };
      case 'G': return { does: 'isotope', end: 'last', count: given };
      case 'n': return { does: 'mass', by: count };
      case 'N': return { does: 'mass', by: -count };
      case 'i': case 'K': return { does: 'describe' };
      case 'y': return { does: 'copy' };
      case 'u': return { does: 'undo', count };
      case '/': return { does: 'search' };
      case ':': return { does: 'line' };
      case '?': return { does: 'help' };
      default: return null;
    }
  }

  forget(): void {
    this.#count = '';
    this.#hasG = false;
  }
}
