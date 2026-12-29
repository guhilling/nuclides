import type { Lang } from '../model/format.ts';

interface Entry {
  /** Wikipedia's article. */
  article: string;
  /** In our own words, for people who hear the term for the first time. */
  text: string;
  /** The forms in which the texts use it, as part of a regular expression. */
  words: string;
}

/** The technical terms of the texts. Where two could begin at the same place, the longer one comes first. */
export const GLOSSARY: Record<Lang, Entry>[] = [
  {
    de: { article: 'Magische Zahl (Physik)', words: 'magischen? (?:Zahl(?:en)?|Neutronenzahl)', text: 'Anzahl von Protonen oder Neutronen, bei der ein Atomkern besonders fest zusammenhält: 2, 8, 20, 28, 50, 82 oder 126.' },
    en: { article: 'Magic number (physics)', words: 'magic (?:neutron )?numbers?', text: 'A number of protons or neutrons at which a nucleus holds together especially well: 2, 8, 20, 28, 50, 82 or 126.' },
  },
  {
    de: { article: 'Kettenreaktion', words: 'Kettenreaktion(?:en)?', text: 'Eine Reaktion löst die nächste aus: Bei der Kernspaltung werden Neutronen frei, die weitere Kerne spalten.' },
    en: { article: 'Nuclear chain reaction', words: 'chain reactions?', text: 'One reaction sets off the next: fission releases neutrons, which split further nuclei.' },
  },
  {
    de: { article: 'Zerfallsreihe', words: 'Zerfallsreihen?', text: 'Die Folge von Zerfällen, bei der ein radioaktiver Kern zum nächsten wird, bis ein stabiler erreicht ist.' },
    en: { article: 'Decay chain', words: 'decay (?:chains?|series)', text: 'The series of decays in which one radioactive nucleus becomes the next, until a stable one is reached.' },
  },
  {
    de: { article: 'Bindungsenergie', words: 'Bindungsenergie', text: 'Die Energie, die man bräuchte, um einen Kern in seine Protonen und Neutronen zu zerlegen.' },
    en: { article: 'Nuclear binding energy', words: 'binding energy', text: 'The energy it would take to pull a nucleus apart into its protons and neutrons.' },
  },
  {
    de: { article: 'Spaltprodukt', words: 'Spaltprodukten?|Spaltprodukte?|Bruchstücken?|Bruchstücke?', text: 'Die leichteren Kerne, in die ein schwerer Kern bei der Spaltung zerbricht. Die meisten sind radioaktiv.' },
    en: { article: 'Nuclear fission product', words: 'fission products?|fragments?', text: 'The lighter nuclei into which a heavy nucleus breaks in fission. Most of them are radioactive.' },
  },
  {
    de: { article: 'Kernspaltung', words: 'Kernspaltung|Spaltung', text: 'Ein schwerer Atomkern zerbricht in meist zwei leichtere. Dabei werden Energie und einige Neutronen frei.' },
    en: { article: 'Nuclear fission', words: '(?:nuclear )?fission', text: 'A heavy nucleus breaks into usually two lighter ones, releasing energy and a few neutrons.' },
  },
  {
    de: { article: 'Kernreaktor', words: '(?:Kernr|R)eaktor(?:en|s)?', text: 'Eine Anlage, in der eine Kettenreaktion von Kernspaltungen gesteuert abläuft, etwa um Strom zu erzeugen.' },
    en: { article: 'Nuclear reactor', words: '(?:nuclear )?reactors?', text: 'A plant in which a chain reaction of nuclear fission runs under control, for example to make electricity.' },
  },
  {
    de: { article: 'Alphastrahlung', words: 'Alphateilchens?|Alphazerf(?:all|älle|ällen)|Alphastrahl(?:ung|er)', text: 'Beim Alphazerfall sendet ein Kern ein Alphateilchen aus: zwei Protonen und zwei Neutronen, also einen Heliumkern.' },
    en: { article: 'Alpha decay', words: 'alpha (?:particles?|decays?|radiation|emitters?)', text: 'In alpha decay, a nucleus sends out an alpha particle: two protons and two neutrons, which is a helium nucleus.' },
  },
  {
    de: { article: 'Betastrahlung', words: 'Beta-?(?:minus-?|plus-?)?zerf(?:all|älle|ällen)|Beta (?:minus|plus)|Betastrahl(?:ung|er)', text: 'Beim Betazerfall wird im Kern ein Neutron zum Proton oder umgekehrt. Dabei fliegt ein Elektron oder ein Positron heraus.' },
    en: { article: 'Beta decay', words: 'beta(?:[- ](?:minus|plus))? (?:decays?|radiation|emitters?)|beta (?:minus|plus)', text: 'In beta decay, a neutron in the nucleus becomes a proton or the other way round. An electron or a positron flies out.' },
  },
  {
    de: { article: 'Gammastrahlung', words: 'Gammastrahl(?:ung|en)', text: 'Sehr energiereiche Strahlung von derselben Art wie Licht. Sie kommt aus dem Atomkern und durchdringt vieles.' },
    en: { article: 'Gamma ray', words: 'gamma (?:rays?|radiation)', text: 'Radiation of the same kind as light, but with far more energy. It comes from the nucleus and passes through many things.' },
  },
  {
    de: { article: 'Kosmische Strahlung', words: 'kosmischen? Strahlung', text: 'Schnelle Teilchen aus dem Weltall, vor allem Protonen, die ständig auf die Lufthülle der Erde treffen.' },
    en: { article: 'Cosmic ray', words: 'cosmic (?:rays?|radiation)', text: 'Fast particles from space, mostly protons, which hit the Earth’s atmosphere all the time.' },
  },
  {
    de: { article: 'Ionisierende Strahlung', words: 'Strahlung', text: 'Hier: Teilchen oder energiereiche Strahlen aus Atomkernen. Sie können Elektronen aus Atomen schlagen und so Zellen schaden.' },
    en: { article: 'Ionizing radiation', words: 'radiation', text: 'Here: particles or energetic rays from nuclei. They can knock electrons out of atoms and so harm cells.' },
  },
  {
    de: { article: 'Neutronenstern', words: 'Neutronensternen?|Neutronensterne?', text: 'Der sehr dichte Rest eines schweren Sterns nach seiner Explosion. Er besteht vor allem aus Neutronen.' },
    en: { article: 'Neutron star', words: 'neutron stars?', text: 'The very dense remains of a heavy star after its explosion, made mostly of neutrons.' },
  },
  {
    de: { article: 'Halbwertszeit', words: 'Halbwertszeit(?:en)?', text: 'Die Zeit, in der von vielen gleichen radioaktiven Kernen die Hälfte zerfällt.' },
    en: { article: 'Half-life', words: 'half-li(?:fe|ves)', text: 'The time in which half of many identical radioactive nuclei decay.' },
  },
  {
    de: { article: 'Radioaktivität', words: 'radioaktiv(?:ität|e[nmrs]?)?|Zerf(?:all|alls|älle|ällen)|zerf(?:allen|ällt|iel)', text: 'Radioaktive Atomkerne sind nicht stabil: Sie wandeln sich irgendwann von selbst um und senden dabei Strahlung aus. Das nennt man Zerfall.' },
    en: { article: 'Radioactive decay', words: 'radioactiv(?:e|ity)|decay(?:s|ed|ing)?', text: 'Radioactive nuclei are not stable: at some point they change by themselves and send out radiation. This is called decay.' },
  },
  {
    de: { article: 'Isomer (Kernphysik)', words: 'Isomere?|metastabil|angeregte[nr]? Zust(?:and|ände)', text: 'Ein Atomkern, der mehr Energie hat als im Grundzustand und eine Weile so bleibt. Ein m hinter der Zahl kennzeichnet ihn, wie bei Tc-99m.' },
    en: { article: 'Nuclear isomer', words: 'isomers?|metastable|excited states?', text: 'A nucleus with more energy than in its ground state, which stays that way for a while. An m after the number marks it, as in Tc-99m.' },
  },
  {
    de: { article: 'Isotop', words: 'Isotop(?:en?|s)?', text: 'Atome desselben Elements, die verschieden viele Neutronen im Kern haben.' },
    en: { article: 'Isotope', words: 'isotopes?', text: 'Atoms of the same element with different numbers of neutrons in the nucleus.' },
  },
  {
    de: { article: 'Nuklid', words: '(?:Radion|N)uklid(?:en?|s)?', text: 'Eine Atomsorte, festgelegt durch die Zahl der Protonen und die Zahl der Neutronen im Kern.' },
    en: { article: 'Nuclide', words: '(?:radio)?nuclides?', text: 'A kind of atom, given by the number of protons and the number of neutrons in its nucleus.' },
  },
  {
    de: { article: 'Edelgase', words: 'Edelgas(?:en?)?', text: 'Die Gase der letzten Spalte des Periodensystems, wie Helium und Neon. Sie gehen kaum Verbindungen ein.' },
    en: { article: 'Noble gas', words: 'noble gas(?:es)?', text: 'The gases in the last column of the periodic table, such as helium and neon. They hardly form compounds.' },
  },
  {
    de: { article: 'Elektronenvolt', words: 'Elektronenvolt|MeV', text: 'Eine sehr kleine Einheit der Energie, passend für einzelne Atome und Kerne. Ein MeV ist eine Million Elektronenvolt.' },
    en: { article: 'Electronvolt', words: 'electronvolts?|MeV', text: 'A very small unit of energy, suited to single atoms and nuclei. One MeV is a million electronvolts.' },
  },
  {
    de: { article: 'Neutrino', words: '(?:Antin|N)eutrinos?', text: 'Ein fast masseloses Teilchen ohne elektrische Ladung, das nahezu alles ungehindert durchquert.' },
    en: { article: 'Neutrino', words: '(?:anti)?neutrinos?', text: 'A particle with almost no mass and no electric charge, which passes through nearly everything.' },
  },
  {
    de: { article: 'Proton', words: 'Proton(?:en)?', text: 'Elektrisch positiv geladenes Teilchen im Atomkern. Die Zahl der Protonen bestimmt, welches Element es ist.' },
    en: { article: 'Proton', words: 'protons?', text: 'A particle in the nucleus with a positive electric charge. The number of protons decides which element it is.' },
  },
  {
    de: { article: 'Neutron', words: 'Neutron(?:en)?', text: 'Teilchen im Atomkern ohne elektrische Ladung, fast gleich schwer wie ein Proton.' },
    en: { article: 'Neutron', words: 'neutrons?', text: 'A particle in the nucleus without electric charge, almost as heavy as a proton.' },
  },
  {
    de: { article: 'Elektron', words: 'Elektron(?:en)?', text: 'Sehr leichtes Teilchen mit negativer elektrischer Ladung. Elektronen bilden die Hülle des Atoms.' },
    en: { article: 'Electron', words: 'electrons?', text: 'A very light particle with a negative electric charge. Electrons form the shell of the atom.' },
  },
  {
    de: { article: 'Atomkern', words: '(?:Atomk|K)ern(?:en?|s)?', text: 'Die winzige Mitte des Atoms aus Protonen und Neutronen. In ihr steckt fast die ganze Masse.' },
    en: { article: 'Atomic nucleus', words: '(?:atomic )?nucle(?:us|i)', text: 'The tiny centre of the atom, made of protons and neutrons. It holds almost all of the mass.' },
  },
  {
    de: { article: 'Molekül', words: 'Molekül(?:en?|s)?', text: 'Mehrere Atome, die chemisch fest miteinander verbunden sind, wie im Wasser H₂O.' },
    en: { article: 'Molecule', words: 'molecules?', text: 'Several atoms held together by chemical bonds, as in water, H₂O.' },
  },
  {
    de: { article: 'Chemisches Element', words: 'Element(?:en?|s)?', text: 'Ein Grundstoff wie Sauerstoff oder Gold. Alle seine Atome haben gleich viele Protonen.' },
    en: { article: 'Chemical element', words: 'elements?', text: 'A basic substance such as oxygen or gold. All its atoms have the same number of protons.' },
  },
  {
    de: { article: 'Atom', words: 'Atom(?:en?|s)?', text: 'Der Baustein aller Stoffe: ein winziger Kern, umgeben von Elektronen.' },
    en: { article: 'Atom', words: 'atoms?', text: 'The building block of all matter: a tiny nucleus surrounded by electrons.' },
  },
];

const patternOf = (lang: Lang) =>
  new RegExp(`(?<![\\p{L}\\d-])(?:${GLOSSARY.map((entry) => `(${entry[lang].words})`).join('|')})(?![\\p{L}\\d]|-\\p{L})`, 'giu');
const PATTERNS: Record<Lang, RegExp> = { de: patternOf('de'), en: patternOf('en') };

/** Cuts a text at the terms it uses for the first time; `seen` holds those that were explained before. */
export function termsIn(text: string, lang: Lang, seen: Set<Entry> = new Set()): (string | { word: string; entry: Entry })[] {
  const parts: (string | { word: string; entry: Entry })[] = [];
  let end = 0;
  for (const match of text.matchAll(PATTERNS[lang])) {
    const entry = GLOSSARY[match.slice(1).findIndex((group) => group !== undefined)]![lang];
    if (seen.has(entry)) continue;
    seen.add(entry);
    if (match.index > end) parts.push(text.slice(end, match.index));
    parts.push({ word: match[0], entry });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

export type Seen = Parameters<typeof termsIn>[2];
