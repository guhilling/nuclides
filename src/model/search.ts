import type { Chart } from './chart.ts';
import { SYMBOLS } from './elements.ts';
import type { Nuclide } from './nuclide.ts';

const plain = (text: string) => text.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/aluminum/, 'aluminium').replace(/cesium/, 'caesium').replace(/sulphur/, 'sulfur').replace(/^jod/, 'iod').replace(/^wismut/, 'bismut').replace(/^kobalt/, 'cobalt');

/** The nuclide that stands for its element: the most abundant one, or else the longest-lived. */
export function mainNuclide(chart: Chart, z: number): Nuclide | undefined {
  const rank = (x: Nuclide) => (x.abundance ?? 0) * 1e40 + (x.stable ? 1e39 : (x.halfLife?.seconds ?? 0));
  return chart.ground.filter((nuclide) => nuclide.z === z).sort((a, b) => rank(b) - rank(a))[0];
}

/**
 * Finds "U-238", "238U", "u 238", "Uran-238", "Tc-99m", "Radon" or "92"; element names in any of the
 * languages given.
 */
export function find(chart: Chart, query: string, names: string[][]): Nuclide | undefined {
  const text = plain(query);
  if (!text) return undefined;
  const elementOf = (word: string) => {
    // The free neutron's symbol is "n" as well; it is found by its name, or as "n-1" and "1n".
    if (word === 'n') return 7;
    const symbol = SYMBOLS.findIndex((item) => item.toLowerCase() === word);
    if (symbol >= 0) return symbol;
    const exact = names.map((list) => list.findIndex((name) => plain(name) === word)).find((z) => z >= 0);
    if (exact !== undefined || word.length < 3) return exact ?? -1;
    return names.map((list) => list.findIndex((name) => plain(name).startsWith(word))).find((z) => z >= 0) ?? -1;
  };
  if (/^\d+$/.test(text)) return mainNuclide(chart, Number(text));
  const ahead = /^([a-z]+)[\s-]*(\d+)([mnpqrx]?)$/.exec(text);
  const behind = /^(\d+)([mnpqrx]?)[\s-]+([a-z]+)$|^(\d+)([a-z]+)$/.exec(text);
  const parts = ahead
    ? [ahead[1]!, ahead[2]!, ahead[3]!]
    : behind && (behind[1] ? [behind[3]!, behind[1], behind[2]!] : [behind[5]!, behind[4]!, '']);
  if (!parts) {
    const z = elementOf(text);
    return z < 0 ? undefined : mainNuclide(chart, z);
  }
  let [word, mass, level] = parts as [string, string, string];
  let z = elementOf(word);
  // "99mTc" without a space: the letter after the number belongs to the level.
  if (z < 0 && !level && /^[mnpqrx]/.test(word)) [level, z] = [word[0]!, elementOf(word.slice(1))];
  const n = Number(mass) - z;
  if (z < 0) return undefined;
  return chart.at(z, n).find((nuclide) => nuclide.level === level) ?? (word === 'n' ? chart.at(0, Number(mass))[0] : undefined);
}
