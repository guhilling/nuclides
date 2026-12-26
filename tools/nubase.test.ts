import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readLine, readNubase } from './nubase.ts';

const text = readFileSync(new URL('../data/nubase_4.mas20.txt', import.meta.url), 'utf8');
const all = readNubase(text);
const get = (id: string) => all.find((record) => record.nuclide.id === id)!;

describe('NUBASE2020', () => {
  it('has the numbers of nuclides its paper names', () => {
    const ground = all.filter(({ nuclide }) => !nuclide.level);
    expect(ground).toHaveLength(3558);
    // 3340 nuclides are observed; the others are predicted.
    expect(ground.filter(({ nuclide }) => nuclide.year)).toHaveLength(3340);
  });

  it('gives every nuclide an id of its own', () => {
    expect(new Set(all.map(({ nuclide }) => nuclide.id)).size).toBe(all.length);
  });

  it('reads uranium-238', () => {
    const { nuclide } = get('U-238');
    expect(nuclide).toMatchObject({ z: 92, n: 146, stable: false, spin: '0+', abundance: 99.2742, year: 1896 });
    expect(nuclide.halfLife).toMatchObject({ value: '4.463', unit: 'Gy', relation: '=', estimated: false });
    expect(nuclide.halfLife!.seconds).toBeCloseTo(4.463e9 * 31_556_926, -10);
    expect(nuclide.decays.map(({ mode, share }) => [mode, share])).toEqual([['A', 100], ['SF', 5.44e-5], ['2B-', 2.2e-10]]);
  });

  it('keeps limits, rough values and expected decays apart', () => {
    expect(get('Tc-99m').nuclide.decays[0]).toMatchObject({ mode: 'IT', share: 100, relation: '~' });
    expect(get('Np-237').nuclide.decays[1]).toMatchObject({ mode: 'SF', share: 2e-10, relation: '<' });
    expect(get('Bi-212n').nuclide.decays[1]).toMatchObject({ mode: 'IT', share: null, relation: '?' });
    expect(get('Bi-212n').nuclide.decays[0]).toMatchObject({ mode: 'B-', share: null, relation: '?' });
  });

  it('reads both decays of a line that lacks its semicolon', () => {
    expect(get('Pd-90').nuclide.decays.map((decay) => decay.mode)).toContain('2p');
  });

  it('knows a stable isomer', () => {
    expect(get('Ta-180m').nuclide).toMatchObject({ stable: true, abundance: 0.01201 });
  });

  it('reads into which level a decay leads', () => {
    expect(get('Ne-24').feeding).toEqual({ 'B-': { gs: 0, m: 100 } });
  });

  it('reads isomers beyond the second', () => {
    // Usually called Lu-177m; NUBASE counts two shorter-lived levels before it.
    expect(get('Lu-177p').nuclide.halfLife).toMatchObject({ value: '160.4', unit: 'd' });
  });

  it('leaves out isomers the evaluators refuted', () => {
    expect(get('Pm-152m')).toBeDefined();
    expect(get('Pm-152n')).toBeUndefined();
  });

  it('reads a half-life of which only a limit is known', () => {
    expect(get('B-18').nuclide.halfLife).toMatchObject({ value: '26', unit: 'ns', relation: '<' });
    expect(get('Cl-30').nuclide.halfLife).toMatchObject({ value: '100', unit: 'ns', relation: '>' });
  });

  it('knows nuclides that do not hold together', () => {
    expect(get('Li-3').nuclide).toMatchObject({ unbound: true, stable: false, halfLife: null });
  });

  it('refuses what it does not know', () => {
    const line = '238 0920   238U    47307.7        1.5                                   4.463 Gy 0.003  0+            15          1896 A=100';
    expect(readLine(line)!.nuclide.id).toBe('U-238');
    expect(() => readLine(line.replace('A=100', '=100'))).toThrow('Unreadable decay');
    expect(() => readLine(line.replace('Gy', 'Qy'))).toThrow('Unknown half-life unit');
  });
});
