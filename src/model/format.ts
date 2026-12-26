import type { HalfLife, Nuclide } from './nuclide.ts';

export type Lang = 'de' | 'en';

const UNITS: Record<Lang, Record<string, string | [one: string, many: string]>> = {
  de: {
    ys: 'ys', zs: 'zs', as: 'as', fs: 'fs', ps: 'ps', ns: 'ns', us: 'µs', ms: 'ms',
    s: ['Sekunde', 'Sekunden'], m: ['Minute', 'Minuten'], h: ['Stunde', 'Stunden'], d: ['Tag', 'Tage'], y: ['Jahr', 'Jahre'],
    My: 'Millionen Jahre', Gy: 'Milliarden Jahre', Ty: 'Billionen Jahre', Py: 'Billiarden Jahre',
    Ey: 'Trillionen Jahre', Zy: 'Trilliarden Jahre', Yy: 'Quadrillionen Jahre',
  },
  en: {
    ys: 'ys', zs: 'zs', as: 'as', fs: 'fs', ps: 'ps', ns: 'ns', us: 'µs', ms: 'ms',
    s: ['second', 'seconds'], m: ['minute', 'minutes'], h: ['hour', 'hours'], d: ['day', 'days'], y: ['year', 'years'],
    My: 'million years', Gy: 'billion years', Ty: 'trillion years', Py: 'quadrillion years',
    Ey: 'quintillion years', Zy: 'sextillion years', Yy: 'septillion years',
  },
};

const LOCALE = { de: 'de-DE', en: 'en-GB' };

/** Keeps the digits as published: "1.60" stays "1,60", as its last zero is a statement. */
export function formatNumber(value: string | number, lang: Lang): string {
  const [whole, fraction] = String(value).split('.');
  // Four digits stay together, as is usual in running text.
  const grouped = whole!.length > 4 ? Number(whole).toLocaleString(LOCALE[lang]) : whole!;
  return fraction === undefined ? grouped : grouped + (lang === 'de' ? ',' : '.') + fraction;
}

/** "1.23 ky" as "1.230 years": moves the point three places without losing or adding digits. */
function thousandfold(value: string): string {
  const [whole, fraction = ''] = value.split('.');
  const digits = whole + fraction.padEnd(3, '0');
  const cut = whole!.length + 3;
  return digits.slice(0, cut).replace(/^0+(?=\d)/, '') + (digits.length > cut ? '.' + digits.slice(cut) : '');
}

export function formatHalfLife({ value, unit, relation, estimated }: HalfLife, lang: Lang): string {
  const number = unit === 'ky' ? thousandfold(value) : value;
  const name = UNITS[lang][unit === 'ky' ? 'y' : unit]!;
  const text = `${formatNumber(number, lang)}\u00a0${typeof name === 'string' ? name : name[number === '1' ? 0 : 1]}`;
  if (relation === '<' || relation === '>') return `${relation}\u00a0${text}`;
  return estimated || relation === '~' ? `≈\u00a0${text}` : text;
}

const WORDS = {
  de: { stable: 'stabil', unbound: 'zerfällt sofort', unknown: 'unbekannt' },
  en: { stable: 'stable', unbound: 'decays at once', unknown: 'unknown' },
};

export function lifeOf({ stable, unbound, halfLife }: Nuclide, lang: Lang): string {
  if (halfLife) return formatHalfLife(halfLife, lang);
  return WORDS[lang][stable ? 'stable' : unbound ? 'unbound' : 'unknown'];
}

/** A share in percent. */
export function formatShare(share: number, lang: Lang): string {
  const digits = share === 0 || share >= 99.995 ? 3 : share > 99 ? 4 : 3;
  const text =
    share !== 0 && share < 0.001
      ? share.toExponential(1).replace(/^(.*?)(\.0)?e-(\d+)$/, (_, m: string, __, e: string) => `${m}·10${superscript('-' + e)}`)
      : String(Number(share.toPrecision(digits)));
  return `${lang === 'de' ? text.replace('.', ',') : text}\u00a0%`;
}

const superscript = (text: string) => [...text].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]!)).join('');

const SIGNS: [RegExp, string][] = [
  [/B-/g, 'β⁻'],
  [/B\+/g, 'β⁺'],
  [/e\+/g, 'e⁺'],
  [/EC/g, 'ε'],
  [/A/g, 'α'],
  [/^IT$/, 'γ'],
];

/** A decay mode as physicists write it: `B-n` as "β⁻n". Beta plus and capture come together: "β⁺/ε". */
export function signOf(mode: string): string {
  if (mode === 'B+') return 'β⁺/ε';
  if (/^\d+[B-Z]/.test(mode) && !/^2B/.test(mode)) return mode.replace(/\d+/g, (digits) => superscript(digits));
  return SIGNS.reduce((text, [pattern, sign]) => text.replace(pattern, sign), mode);
}
