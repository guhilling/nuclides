import table from './elements.psv?raw';
import type { Lang } from '../model/format.ts';

export interface ElementFacts {
  symbol: string;
  name: Record<Lang, string>;
  /** `null`: known since antiquity or the Middle Ages. */
  year: number | null;
  by: string;
  properties: Record<Lang, string>;
  uses: Record<Lang, string>;
}

const NEUTRON: ElementFacts = {
  symbol: 'n',
  name: { de: 'Neutron', en: 'Neutron' },
  year: 1932,
  by: 'James Chadwick',
  properties: {
    de: 'Kein Element, sondern ein Baustein der Atomkerne; frei zerfällt es mit einer Halbwertszeit von rund zehn Minuten',
    en: 'Not an element but a building block of nuclei; on its own it decays with a half-life of about ten minutes',
  },
  uses: {
    de: 'Löst Kernspaltungen aus; Forschung mit Neutronenstrahlen',
    en: 'Triggers nuclear fission; research with neutron beams',
  },
};

/** By the number of protons; the neutron comes first. */
export const ELEMENTS: ElementFacts[] = [
  NEUTRON,
  ...table
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const [symbol, de, en, year, by, propertiesDe, propertiesEn, usesDe, usesEn] = line.split('|') as string[];
      return {
        symbol: symbol!,
        name: { de: de!, en: en! },
        year: year ? Number(year) : null,
        by: by!,
        properties: { de: propertiesDe!, en: propertiesEn! },
        uses: { de: usesDe!, en: usesEn! },
      };
    }),
];

/** The discoverers are written once; only these words differ. */
export const discoverers = (by: string, lang: Lang): string =>
  lang === 'de'
    ? by
    : by
        .replace('und Kollegen', 'and colleagues')
        .replace('Vereinigtes Institut für Kernforschung', 'Joint Institute for Nuclear Research')
        .replace('Juri', 'Yuri')
        .replace('Region Moskau', 'Moscow region')
        .replaceAll(' und ', ' and ');
