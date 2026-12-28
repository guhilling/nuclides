import { ELEMENTS } from '../content/elements.ts';
import { TEXTS } from '../content/texts.ts';
import art from '../data/ascii.json';
import file from '../data/nuclides.json';
import { Chart } from '../model/chart.ts';
import { lifeOf } from '../model/format.ts';
import type { NuclideFile } from '../model/load.ts';
import { mainNuclide } from '../model/search.ts';
import { elementCard, nuclideCard, pictureOf } from './card.ts';
import { chartGrid, signFor, tableGrid } from './maps.ts';

const SITE = 'https://nuclides.hilling.it';
const LANGS = ['de', 'en'] as const;
const pictures = art as Record<string, string[]>;

/** Every text file by its name: `curl https://nuclides.hilling.it/txt/Tc-99`. Each holds both languages, German first. */
export function textFiles(): Map<string, string> {
  const chart = new Chart(file as unknown as NuclideFile);
  const sign = (x: Parameters<typeof signFor>[0]) => signFor(x, chart);
  const files = new Map<string, string>();
  const add = (name: string, lines: string[]) => files.set(name, `${lines.join('\n')}\n`);
  const source = 'NUBASE2020, CC BY 3.0, https://doi.org/10.1088/1674-1137/abddae';
  const known = chart.all.filter((x) => chart.at(x.z, x.n)[0]!.year !== null);
  const both = (part: (lang: (typeof LANGS)[number]) => string[]) => [...part('de'), '', '', ...part('en')];
  for (const nuclide of known) {
    add(nuclide.id, [...both((lang) => nuclideCard(nuclide, chart, TEXTS[lang], lang)), '', `${SITE}/#${nuclide.id}`, `${SITE}/txt/${nuclide.symbol}`, source]);
  }
  ELEMENTS.forEach(({ name, symbol }, z) => {
    // On a disk that does not tell "n" from "N", the neutron would replace nitrogen.
    if (!z) return;
    const isotopes = known.filter((x) => x.z === z && !x.level);
    const picture = pictureOf(z);
    add(symbol, [
      ...(picture ? [...pictures[picture]!, ''] : []),
      ...both((lang) => {
        const head = `${z} ${symbol}  ${name[lang]}`;
        return [head, '='.repeat(head.length), ...elementCard(z, TEXTS[lang], lang), '', ...isotopes.map((x) => `${sign(x)} ${x.id.padEnd(8)} ${lifeOf(x, lang)}`)];
      }),
      '',
      source,
    ]);
  });
  const legend = both((lang) => TEXTS[lang].ascii.signs.map(([char, meaning]) => `${char}  ${meaning}`));
  add('table', [tableGrid(ELEMENTS.map((_, z) => mainNuclide(chart, z)!)).toString(), '', `curl ${SITE}/txt/Fe`]);
  add('chart', [chartGrid(known.filter((x) => !x.level), sign).toString(), '', ...legend, '', source]);
  add('help', [
    ...both((lang) => TEXTS[lang].ascii.files),
    '',
    ...['help', 'table', 'chart', 'Tc', 'Tc-99', 'Tc-99m'].map((name) => `curl ${SITE}/txt/${name}`),
  ]);
  return files;
}
