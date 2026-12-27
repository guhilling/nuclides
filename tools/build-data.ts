/**
 * Writes src/data/nuclides.json from NUBASE2020 and data/corrections.json (doc/data.md).
 * Run it with `npm run data` after changing either.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { stepOf } from '../src/model/decay.ts';
import { SECONDS } from '../src/model/units.ts';
import type { Row, NuclideFile } from '../src/model/load.ts';
import type { Nuclide } from '../src/model/nuclide.ts';
import { readNubase, type Record_ } from './nubase.ts';

interface Corrections {
  values: { id: string; field: 'year'; from: number; to: number; reason: string }[];
  modes: { id: string; from: string; to: string; reason: string }[];
  feeding: { id: string; mode: string; levels: Record_['feeding'][string]; reason: string }[];
}

/** Isomers that live shorter than this say little to the site's visitors. */
const SHORTEST_ISOMER = 1e-3;
/** Shorter, but with a story: the nuclear clock. */
const NOTABLE = ['Th-229m'];

/** Refuses a correction whose original value has changed: the source may have been corrected. */
export function correct(records: Record_[], corrections: Corrections): void {
  const find = (id: string) => {
    const record = records.find(({ nuclide }) => nuclide.id === id);
    if (!record) throw new Error(`Correction for an unknown nuclide: ${id}`);
    return record;
  };
  for (const { id, field, from, to } of corrections.values) {
    const { nuclide } = find(id);
    if (nuclide[field] !== from) throw new Error(`${id}: ${field} is ${nuclide[field]}, not ${from}; is the correction still needed?`);
    nuclide[field] = to;
  }
  for (const { id, from, to } of corrections.modes) {
    const decay = find(id).nuclide.decays.find(({ mode }) => mode === from);
    if (!decay) throw new Error(`${id}: has no ${from}; is the correction still needed?`);
    decay.mode = to;
  }
  for (const { id, mode, levels } of corrections.feeding) {
    const record = find(id);
    if (record.feeding[mode]) throw new Error(`${id}: NUBASE gives the levels of ${mode} itself by now`);
    record.feeding[mode] = levels;
  }
}

/** Throws on a mode the site could not show. */
const checkModes = (records: Record_[]) => records.forEach(({ nuclide }) => nuclide.decays.forEach(({ mode }) => stepOf(mode)));

const rowOf = (x: Nuclide): Row => [
  x.z,
  x.a,
  x.level,
  x.stable ? 1 : x.unbound ? 2 : 0,
  x.halfLife && [x.halfLife.value, x.halfLife.unit, x.halfLife.relation, x.halfLife.estimated ? 1 : 0],
  x.spin,
  x.abundance,
  x.year,
  x.massExcess,
  x.decays.map((d) => [d.mode, d.share, d.relation, d.estimated ? 1 : 0]),
];

export function build(): NuclideFile {
  const read = (name: string) => readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8');
  const records = readNubase(read('nubase_4.mas20.txt'));
  correct(records, JSON.parse(read('corrections.json')) as Corrections);
  checkModes(records);
  const kept = records.filter(
    ({ nuclide: x }) => !x.level || x.stable || NOTABLE.includes(x.id) || (x.halfLife && Number(x.halfLife.value) * SECONDS[x.halfLife.unit]! >= SHORTEST_ISOMER),
  );
  return {
    nuclides: kept.map(({ nuclide }) => rowOf(nuclide)),
    feeding: Object.fromEntries(
      kept.filter(({ feeding }) => Object.keys(feeding).length).map(({ nuclide, feeding }) => [nuclide.id, feeding]),
    ),
  };
}

if (import.meta.main) {
  const target = new URL('../src/data/nuclides.json', import.meta.url);
  const { nuclides, feeding } = build();
  // A row each, so that a change can be read in a diff.
  const rows = nuclides.map((row) => JSON.stringify(row)).join(',\n');
  writeFileSync(target, `{"feeding":${JSON.stringify(feeding)},\n"nuclides":[\n${rows}\n]}\n`);
  console.log(`${nuclides.length} nuclides and isomers written`);
}
