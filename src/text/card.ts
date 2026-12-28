import { discoverers, ELEMENTS } from '../content/elements.ts';
import type { Picture, Previews } from '../content/previews.ts';
import type { Texts } from '../content/texts.ts';
import file from '../data/previews.json';
import type { Chart } from '../model/chart.ts';
import { daughterOf } from '../model/decay.ts';
import { formatNumber, formatShare, lifeOf, signOf, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { bindingEnergy, compare } from '../model/scale.ts';
import { nameOf } from '../view/details.ts';
import { articleOf, authorsOf } from '../view/preview.ts';

const previews = file as Previews;
export const WIDTH = 64;

/** Breaks a text into lines, each beginning with `indent`; what is too long for a line, such as an address, stays whole. */
export function wrap(text: string, width = WIDTH, indent = ''): string[] {
  const lines: string[] = [];
  let line = '';
  // A number stays with its unit, as the space between them does not break.
  for (const word of text.split(/[ \n]+/)) {
    if (line && indent.length + line.length + 1 + word.length > width) {
      lines.push(indent + line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, indent + line] : lines;
}

/** A name on the left and its value on the right, which goes on below itself. */
function fact(name: string, value: string): string[] {
  const column = 28;
  const [first, ...rest] = wrap(value, WIDTH - column);
  return [`${name.padEnd(column)}${first ?? ''}`, ...rest.map((line) => ' '.repeat(column) + line)];
}

const title = (text: string) => ['', text, '-'.repeat(text.length)];

/** What is known of a nuclide, and its main way down. */
export function nuclideCard(nuclide: Nuclide, chart: Chart, texts: Texts, lang: Lang): string[] {
  const element = ELEMENTS[nuclide.z]!;
  const name = `${nuclide.id}  ${element.name[lang]}`;
  const comparison = compare(nuclide);
  const energy = bindingEnergy(nuclide);
  const branches = chart.branches(nuclide);
  const chain = chart.mainChain(nuclide);
  return [
    name,
    '='.repeat(name.length),
    `${texts.protons(nuclide.z)}, ${texts.neutrons(nuclide.n)}`,
    '',
    ...fact(texts.halfLife, lifeOf(nuclide, lang) + (comparison ? ` (${texts.compare[comparison]})` : '')),
    ...(nuclide.abundance ? fact(texts.abundance, formatShare(nuclide.abundance, lang)) : []),
    ...(nuclide.level ? [] : fact(texts.discovered, nuclide.year ? String(nuclide.year) : texts.neverSeen)),
    ...(energy === null ? [] : fact(texts.binding, `${formatNumber(energy.toFixed(3), lang)} MeV`)),
    ...(nuclide.spin ? fact(texts.spin, nuclide.spin.replace(/[*&]/g, '').trim()) : []),
    ...(branches.length ? title(texts.decays) : []),
    ...branches.flatMap(({ mode, to, share, assumed }) =>
      fact(`${assumed ? '≈ ' : ''}${formatShare(share * 100, lang)}`, `${signOf(mode)} -> ${to?.id ?? daughterOf(nuclide, mode) ?? texts.fissionTo}  (${nameOf(mode, texts)}${assumed ? `; ${texts.assumed}` : ''})`)),
    ...(chain.length > 1 ? title(texts.strips.chain) : []),
    ...(chain.length > 1 ? chain.flatMap((x, i) => [...(i ? [`  | ${signOf(chart.branches(chain[i - 1]!)[0]!.mode)}`] : []), `${x.id.padEnd(9)} ${lifeOf(x, lang)}`]) : []),
  ];
}

/** Who made a picture and who wrote a text, as their licences ask for. */
function pictureLine({ author, licence, licenceUrl, source, shows }: Picture, texts: Texts, lang: Lang): string[] {
  return [
    ...(shows ? wrap(shows[lang]) : []),
    ...wrap(`${texts.picture}: ${author || texts.unknown}, ${licence}${licenceUrl ? ` ${licenceUrl}` : ''}, ${texts.ascii.drawn}`),
    source,
  ];
}

/** What is known of an element, with the beginning of its article. */
export function elementCard(z: number, texts: Texts, lang: Lang): string[] {
  const { year, by, properties, uses } = ELEMENTS[z]!;
  const { picture, ...articles } = previews[articleOf(z)]!;
  const article = articles[lang] ?? articles.en;
  return [
    ...title(texts.element),
    ...fact(texts.by, year ? `${discoverers(by, lang)}, ${year}` : texts.known),
    ...fact(texts.properties, properties[lang]),
    ...fact(texts.uses, uses[lang]),
    ...title(`Wikipedia: ${article.title}`),
    ...wrap(article.text),
    '',
    `${texts.readOn}: ${article.url}`,
    `${texts.authors}: ${authorsOf(article.url)}`,
    `${texts.excerpt} CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/`,
    ...(picture ? ['', ...pictureLine(picture, texts, lang)] : []),
  ];
}

/** The name under which an element's picture is kept in ascii.json. */
export const pictureOf = (z: number): string | null => previews[articleOf(z)]!.picture?.file ?? null;
