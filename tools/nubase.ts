import { SYMBOLS } from '../src/model/elements.ts';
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

const LEVELS = ['m', 'n', 'p', 'q', 'r', 'x'];

/**
 * Reads one line of the file; `null` for isobaric analogue states and for isomers the evaluators
 * marked as refuted. The digits 3 to 6 stand for isomers where a nuclide has more than two, and
 * otherwise for short-lived levels, which the build's limit on the half-life leaves out.
 */
export function readLine(line: string): Record_ | null {
  const padded = line.padEnd(120);
  const kind = padded[7]!;
  if (!'0123456'.includes(kind) || padded.slice(42, 54).includes('non-exist')) return null;
  const letter = padded[16]!.trim();
  if (letter && !LEVELS.includes(letter)) throw new Error(`Unknown level "${letter}": ${line}`);
  const level = letter as Level;
  const a = Number(padded.slice(0, 3));
  const z = Number(padded.slice(4, 7));
  const symbol = SYMBOLS[z];
  if (!symbol) throw new Error(`Unknown element ${z}: ${line}`);

  const time = padded.slice(69, 78).trim();
  const stable = time === 'stbl';
  const unbound = time === 'p-unst';
  // Where only a limit is known, it stands in the column of the uncertainty: "<26 ns".
  const limit = /^([<>][\d.]+)\s*([a-zA-Z]+)$/.exec(padded.slice(80, 88).trim());
  let halfLife: HalfLife | null = null;
  if (time && !stable && !unbound) halfLife = readHalfLife(time, padded.slice(78, 80).trim());
  else if (!time && limit) halfLife = readHalfLife(limit[1]!, limit[2]!);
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
      unbound,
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
