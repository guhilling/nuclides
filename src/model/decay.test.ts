import { describe, expect, it } from 'vitest';
import { containedIn, daughterOf, familyOf, stepOf } from './decay.ts';

describe('stepOf', () => {
  it.each([
    ['A', -2, -2],
    ['B-', 1, -1],
    ['B+', -1, 1],
    ['EC', -1, 1],
    ['EC+B+', -1, 1],
    ['2B-', 2, -2],
    ['IT', 0, 0],
    ['p', -1, 0],
    ['2n', 0, -2],
    ['B-2n', 1, -3],
    ['B+pA', -4, -1],
    ['B-t', 0, -3],
    ['14C', -6, -8],
    ['12C', -6, -6],
    ['24Ne+26Ne', -10, -14],
  ])('%s', (mode, dz, dn) => {
    expect(stepOf(mode)).toEqual({ dz, dn });
  });

  it('has no single daughter for fission', () => {
    expect(stepOf('SF')).toBeNull();
    expect(stepOf('B+SF')).toBeNull();
  });

  it('refuses an unknown mode', () => {
    expect(() => stepOf('B-x')).toThrow('Unknown decay mode');
  });
});

it('sorts modes into families', () => {
  expect(['A', 'B-n', 'e+', 'SF', '2p', 'n', '14C', 'IT'].map(familyOf)).toEqual([
    'alpha', 'beta-minus', 'beta-plus', 'fission', 'proton', 'neutron', 'cluster', 'isomeric',
  ]);
});

it('knows which shares are part of another', () => {
  expect(['B-n', 'B+p', 'EC', 'B-', '2B-', 'A', 'B-SF'].map(containedIn)).toEqual(['B-', 'B+', 'B+', null, null, null, 'B-']);
});

it('names the daughter, whether or not it was ever seen', () => {
  expect(daughterOf({ z: 107, n: 169 }, 'A')).toBe('Db-272');
  expect(daughterOf({ z: 3, n: 0 }, 'p')).toBe('He-2');
  expect(daughterOf({ z: 98, n: 154 }, 'SF')).toBeNull();
});
