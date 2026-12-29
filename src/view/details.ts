import { discoverers, ELEMENTS } from '../content/elements.ts';
import type { Seen } from '../content/glossary.ts';
import type { Texts } from '../content/texts.ts';
import type { Chart } from '../model/chart.ts';
import { daughterOf, familyOf } from '../model/decay.ts';
import { formatNumber, formatShare, lifeOf, signOf, type Lang } from '../model/format.ts';
import type { Nuclide } from '../model/nuclide.ts';
import { bindingEnergy, compare, isPrimordial } from '../model/scale.ts';
import type { Colours } from './colours.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import { articleOf, preview } from './preview.ts';
import { withTerms } from './terms.ts';

/** "Beta minus, then neutron": the words for a mode, put together from its parts. */
export function nameOf(mode: string, texts: Texts, isShort = false): string {
  // The data does not tell the two apart where they compete; the short name leaves out the capture.
  if (isShort && mode === 'B+') return texts.modes['e+']!;
  const known = texts.modes[mode];
  if (known) return known;
  const beta = /^(2?B[-+])(.+)$/.exec(mode);
  if (beta) return `${nameOf(beta[1]!, texts, isShort)}, ${texts.delayed} ${nameOf(beta[2]!, texts)}`;
  const many = /^(\d)([npA])$/.exec(mode);
  if (many) return `${many[1]} × ${texts.modes[many[2]!]}`;
  return /^\d+[A-Z]/.test(mode) ? `${texts.families.cluster}: ${signOf(mode)}` : signOf(mode);
}

/** What happens in a decay, in a sentence. */
export const emits = (mode: string, texts: Texts): string =>
  mode.endsWith('SF') ? `${texts.emits.fission}. ${texts.legend.burstLong}` : texts.emits[familyOf(mode)];

const link = (nuclide: Nuclide) => h('a', { href: `#${nuclide.id}` }, nuclide.id);

export function describe(nuclide: Nuclide, chart: Chart, texts: Texts, lang: Lang, colours: Colours, play: { label: string; tip: string; action: () => void } | null, withPreview: boolean, nerd: boolean): Node[] {
  const element = ELEMENTS[nuclide.z]!;
  const branches = chart.branches(nuclide);
  const chain = chart.mainChain(nuclide);
  const end = chain.at(-1)!;
  const energy = bindingEnergy(nuclide);
  const comparison = compare(nuclide);
  const levels = chart.at(nuclide.z, nuclide.n).filter((x) => x !== nuclide);
  const parents = chart.parents(nuclide).filter(({ from, share }) => from.year && share > 0.01);
  const seen = new Set<never>();
  const explained = (text: string) => withTerms(text, lang, seen);
  const fact = (name: string, ...value: (Node | string | false | null)[]) => [h('dt', {}, explained(name)), h('dd', {}, ...value)];
  const nodes: (Node | false)[] = [
    h('h2', { class: 'big', 'aria-label': `${element.name[lang]}-${nuclide.a}${nuclide.level}` }, h('sup', {}, `${nuclide.a}${nuclide.level}`), nuclide.symbol),
    h('p', { class: 'sub' }, explained(`${element.name[lang]} · ${texts.protons(nuclide.z)}, ${texts.neutrons(nuclide.n)}`)),
    h(
      'div',
      { class: 'facts' },
      h(
      'dl',
      {},
      fact(texts.halfLife, lifeOf(nuclide, lang), comparison && h('small', {}, texts.compare[comparison])),
      nuclide.abundance ? fact(texts.abundance, formatShare(nuclide.abundance, lang), isPrimordial(nuclide) && h('small', {}, texts.primordialLong)) : [],
      nuclide.level ? [] : fact(texts.discovered, nuclide.year ? String(nuclide.year) : texts.neverSeen),
      ),
      play && h('button', { id: 'play', class: 'decay', 'data-tip': play.tip, 'aria-description': play.tip, 'aria-keyshortcuts': 'Space', onclick: play.action }, h('span', { class: 'round' }, icon('play')), play.label),
    ),
    branches.length > 0 && h('h3', {}, explained(texts.decays)),
    branches.length > 0 &&
      h('div', { class: 'bar' }, branches.map(({ mode, share }) => h('span', { style: `width:${share * 100}%;background:${colours.family[familyOf(mode)]}` }))),
    branches.length > 0 &&
      h(
        'ul',
        { class: 'modes' },
        branches.map(({ mode, to, share, assumed }) =>
          h(
            'li',
            { 'data-tip': emits(mode, texts) },
            h('i', { style: `background:${colours.family[familyOf(mode)]}` }),
            h('span', {}, `${nameOf(mode, texts, !nerd)} → `, to ? link(to) : (daughterOf(nuclide, mode) ?? texts.fissionTo)),
            h('span', {}, assumed && share > 0.99 ? '' : `${assumed ? '≈ ' : ''}${formatShare(share * 100, lang)}`),
            assumed && h('small', {}, texts.assumed),
          ),
        ),
      ),
    chain.length > 1 && h('p', {}, h('small', {}, texts.chainTo(chain.length - 1, end.id, end.stable))),
    h('h3', { class: 'about' }, texts.element),
    h('dl', {}, elementFacts(nuclide.z, texts, lang, seen)),
    withPreview && preview(articleOf(nuclide.z), texts, lang),
    nerd && parents.length > 0 && h('h3', {}, texts.origins),
    nerd && parents.length > 0 &&
      h(
        'ul',
        { class: 'links' },
        parents.slice(0, 8).map(({ from, mode }) => h('li', {}, link(from), ` ${signOf(mode)}`)),
        parents.length > 8 && h('li', {}, texts.more(parents.length - 8)),
      ),
    nerd && levels.length > 0 && h('h3', {}, explained(nuclide.level ? texts.groundState : texts.isomers)),
    nerd && levels.length > 0 && h('ul', { class: 'links' }, levels.map((x) => h('li', {}, link(x), ` ${lifeOf(x, lang)}`))),
    nerd && h('h3', {}, explained(texts.binding)),
    nerd && h('p', {}, energy === null ? texts.unknown : `${formatNumber(energy.toFixed(3), lang)} MeV`),
    nerd && nuclide.spin !== '' && h('p', {}, h('small', {}, `${texts.spin}: ${nuclide.spin.replace(/[*&]/g, '').trim()}`)),
  ];
  return nodes.filter((node): node is Node => node !== false);
}

export function elementFacts(z: number, texts: Texts, lang: Lang, seen: Seen = new Set()): Node[] {
  const { year, by, properties, uses } = ELEMENTS[z]!;
  return [
    [texts.by, year ? `${discoverers(by, lang)}, ${year}` : texts.known],
    [texts.properties, properties[lang]],
    [texts.uses, uses[lang]],
  ].map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, withTerms(value!, lang, seen))));
}
