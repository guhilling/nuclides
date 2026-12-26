import { SYMBOLS } from '../src/model/elements.ts';
import { stepOf } from '../src/model/decay.ts';
import { SECONDS } from '../src/model/units.ts';
import { idOf, type Decay, type HalfLife, type Level, type Nuclide, type Relation } from '../src/model/nuclide.ts';

const NUMBER = String.raw`[\d.]+(?:[eE][+-]?\d+)?`;

function readHalfLife(text: string, unit: string): HalfLife | null {
  const match = new RegExp(`^([<>~]?)(${NUMBER})(#?)$`).exec(text);
  if (!match) throw new Error(`Unreadable half-life: "${text}"`);
  const factor = SECONDS[unit];
  if (!factor) throw new Error(`Unknown half-life unit: "${unit}"`);
  return {
    seconds: Number(match[2]) * factor,
    value: match[2]!,
    unit,
    relation: (match[1] || '=') as Relation,
    estimated: match[3] === '#',
  };
}

export interface Record_ {
  nuclide: Nuclide;
  /** Where a decay leads among the daughter's levels, in percent: `B-=100[gs=0,m=100]`. */
  feeding: Record<string, Partial<Record<'gs' | Level, number>>>;
}

/** Reads one line of the file; `null` for levels that are neither ground state nor isomer. */
export function readLine(line: string): Record_ | null {
  const padded = line.padEnd(120);
  const kind = padded[7]!;
  if (!'012'.includes(kind)) return null;
  const level = (['', 'm', 'n'] as const)[Number(kind) as 0 | 1 | 2];
  const a = Number(padded.slice(0, 3));
  const z = Number(padded.slice(4, 7));
  const symbol = SYMBOLS[z];
  if (!symbol) throw new Error(`Unknown element ${z}: ${line}`);

  const time = padded.slice(69, 78).trim();
  const stable = time === 'stbl';
  const halfLife = !time || stable || time === 'p-unst' ? null : readHalfLife(time, padded.slice(78, 80).trim());
  const mass = padded.slice(18, 31).trim();
  const year = padded.slice(114, 118).trim();

  let abundance: number | null = null;
  const decays: Decay[] = [];
  const feeding: Record_['feeding'] = {};
  // "B+p ? 2p ?" (Pd-90) lacks its semicolon.
  const modes = padded.slice(119).replace(/\?\s+(?=\S)/g, '?;').split(';');
  for (const raw of modes) {
    const text = raw.trim();
    if (!text) continue;
    const match = new RegExp(`^([^\\s=~<>?]+)\\s*([=~<>]?)\\s*(\\?|${NUMBER})?(#?)`).exec(text);
    if (!match) throw new Error(`Unreadable decay "${text}": ${line}`);
    const [, mode, relation, value, hash] = match as unknown as [string, string, string, string?, string?];
    const share = value && value !== '?' ? Number(value) : null;
    if (mode === 'IS') {
      abundance = share;
      continue;
    }
    stepOf(mode); // throws on a mode the site could not show
    decays.push({
      mode,
      share,
      relation: share === null ? '?' : ((relation || '=') as Relation),
      estimated: hash === '#',
    });
    const levels = /\[(.+)\]/.exec(text)?.[1];
    if (levels) {
      feeding[mode] = Object.fromEntries(levels.split(',').map((part) => part.split('=')).map(([k, v]) => [k, Number(v)]));
    }
  }
  return {
    nuclide: {
      id: idOf(symbol, a, level),
      z,
      n: a - z,
      a,
      symbol,
      level,
      stable,
      halfLife,
      spin: padded.slice(88, 102).trim().replace(/[*#]/g, '').replace(/T=.*/, '').trim(),
      abundance,
      year: year ? Number(year) : null,
      massExcess: mass ? Number(mass.replace('#', '')) : null,
      decays,
    },
    feeding,
  };
}

export const readNubase = (text: string): Record_[] =>
  text
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map(readLine)
    .filter((record) => record !== null);
