import { describe, expect, it } from 'vitest';
import { formatHalfLife, formatShare, signOf } from './format.ts';
import type { HalfLife } from './nuclide.ts';

const life = (value: string, unit: string, rest: Partial<HalfLife> = {}): HalfLife => ({ seconds: 1, value, unit, relation: '=', estimated: false, ...rest });

describe('formatHalfLife', () => {
  it.each([
    [life('4.463', 'Gy'), '4,463 Milliarden Jahre', '4.463 billion years'],
    [life('5.70', 'ky'), '5700 Jahre', '5700 years'],
    [life('245.5', 'ky'), '245.500 Jahre', '245,500 years'],
    [life('1.5998', 'ky'), '1599,8 Jahre', '1599.8 years'],
    [life('1', 'd'), '1 Tag', '1 day'],
    [life('163.47', 'us'), '163,47 µs', '163.47 µs'],
    [life('26', 'ns', { relation: '<' }), '< 26 ns', '< 26 ns'],
    [life('5', 's', { estimated: true }), '≈ 5 Sekunden', '≈ 5 seconds'],
    [life('20.1', 'Ey'), '20,1 Trillionen Jahre', '20.1 quintillion years'],
  ])('%o', (halfLife, de, en) => {
    expect(formatHalfLife(halfLife, 'de').replaceAll('\u00a0', ' ')).toBe(de);
    expect(formatHalfLife(halfLife, 'en').replaceAll('\u00a0', ' ')).toBe(en);
  });
});

it.each([
  [100, '100 %'], [64.05, '64 %'], [99.98, '99,98 %'], [0.014, '0,014 %'], [5.4e-5, '5,4·10⁻⁵ %'], [0, '0 %'], [3.2e-9, '3,2·10⁻⁹ %'],
])('formatShare(%d)', (share, text) => {
  expect(formatShare(share, 'de').replace('\u00a0', ' ')).toBe(text);
});

it.each([['A', 'α'], ['B-n', 'β⁻n'], ['B+', 'β⁺/ε'], ['B+p', 'β⁺p'], ['2B-', '2β⁻'], ['EC', 'ε'], ['14C', '¹⁴C'], ['IT', 'γ'], ['SF', 'SF']])(
  'signOf(%s)',
  (mode, sign) => expect(signOf(mode)).toBe(sign),
);
