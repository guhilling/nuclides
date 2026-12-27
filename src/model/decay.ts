import { protonsOf, SYMBOLS } from './elements.ts';

/** What a chart colours: every decay mode belongs to one family. */
export type Family = 'alpha' | 'beta-minus' | 'beta-plus' | 'fission' | 'proton' | 'neutron' | 'cluster' | 'isomeric';

/** What a decay does to the nucleus. `null`: it breaks into varying fragments (fission). */
export interface Step {
  dz: number;
  dn: number;
}

const LIGHT: Record<string, Step> = {
  n: { dz: 0, dn: -1 },
  p: { dz: -1, dn: 0 },
  d: { dz: -1, dn: -1 },
  t: { dz: -1, dn: -2 },
  A: { dz: -2, dn: -2 },
};

const BETA: [RegExp, Step][] = [
  [/^2B-/, { dz: 2, dn: -2 }],
  [/^2B\+/, { dz: -2, dn: 2 }],
  [/^B-/, { dz: 1, dn: -1 }],
  [/^(B\+|EC\+B\+|EC|e\+)/, { dz: -1, dn: 1 }],
];

/**
 * Reads a decay mode as NUBASE writes it: `A`, `B-`, `2B-`, `EC`, `B-2n` (beta minus, then two
 * neutrons), `14C` (a carbon-14 nucleus), `IT`, `SF`. Throws on anything it does not know, so
 * that a new edition's modes are noticed.
 */
export function stepOf(mode: string): Step | null {
  if (mode === 'IT') return { dz: 0, dn: 0 };
  if (mode.endsWith('SF')) return null;
  let dz = 0;
  let dn = 0;
  let rest = mode;
  for (const [pattern, step] of BETA) {
    if (pattern.test(rest)) {
      dz += step.dz;
      dn += step.dn;
      rest = rest.replace(pattern, '');
      break;
    }
  }
  // "24Ne+26Ne": either of two clusters, not told apart by the measurement; the first stands for both.
  if (rest.includes('+')) rest = rest.split('+')[0]!;
  while (rest) {
    const cluster = /^(\d+)([A-Z][a-z]?)$/.exec(rest);
    const z = cluster && cluster[2] !== 'A' ? protonsOf(cluster[2]!) : undefined;
    if (cluster && z) {
      dz -= z;
      dn -= Number(cluster[1]) - z;
      break;
    }
    const light = /^(\d?)([npdtA])/.exec(rest);
    if (!light) throw new Error(`Unknown decay mode: ${mode}`);
    const count = Number(light[1] || 1);
    const step = LIGHT[light[2]!]!;
    dz += count * step.dz;
    dn += count * step.dn;
    rest = rest.slice(light[0].length);
  }
  return { dz, dn };
}

/** The daughter's name, even where the data has no such nuclide; `null` for fragments. */
export function daughterOf({ z, n }: { z: number; n: number }, mode: string): string | null {
  const step = stepOf(mode);
  return step && `${SYMBOLS[z + step.dz]}-${z + n + step.dz + step.dn}`;
}

export function familyOf(mode: string): Family {
  if (mode === 'IT') return 'isomeric';
  if (/^2?B-/.test(mode)) return 'beta-minus';
  if (/^(2?B\+|EC|e\+)/.test(mode)) return 'beta-plus';
  if (mode === 'SF') return 'fission';
  if (mode === 'A') return 'alpha';
  if (/^\d?p$/.test(mode)) return 'proton';
  if (/^\d?n$/.test(mode)) return 'neutron';
  return 'cluster';
}

/**
 * The mode whose share already contains this one's, if there is one. NUBASE counts what follows a
 * beta decay twice: in `B-=100;B-n=7.1`, the 7.1 % are part of the 100 %; and `EC` and `e+` are the
 * two parts of `B+`.
 */
export function containedIn(mode: string): string | null {
  if (mode === 'EC' || mode === 'e+' || mode === 'EC+B+') return 'B+';
  const beta = /^(B-|B\+)./.exec(mode);
  return beta ? beta[1]! : null;
}
