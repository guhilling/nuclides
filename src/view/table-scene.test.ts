import { expect, it } from 'vitest';
import { ELEMENTS } from '../content/elements.ts';
import { placeOf } from './table-scene.ts';

it.each([
  [1, 0, 0], [2, 17, 0], [5, 12, 1], [10, 17, 1], [21, 2, 3], [26, 7, 3], [56, 1, 5], [57, 2, 7.35], [71, 16, 7.35], [72, 3, 5], [82, 13, 5], [92, 5, 8.35], [104, 3, 6], [118, 17, 6],
])('puts element %d in its group and period', (z, column, row) => expect(placeOf(z)).toEqual([column, row]));

it('gives every element a place of its own', () => {
  expect(new Set(Array.from({ length: 119 }, (_, z) => placeOf(z).join())).size).toBe(119);
});

it('looks like the periodic table', () => {
  const rows = new Map<number, string[]>();
  for (let z = 1; z <= 118; z++) {
    const [column, row] = placeOf(z);
    if (!rows.has(row)) rows.set(row, Array<string>(18).fill('.'));
    rows.get(row)![column] = ELEMENTS[z]!.symbol;
  }
  expect([...rows].sort(([a], [b]) => a - b).map(([, row]) => row.join(' '))).toEqual([
    'H . . . . . . . . . . . . . . . . He',
    'Li Be . . . . . . . . . . B C N O F Ne',
    'Na Mg . . . . . . . . . . Al Si P S Cl Ar',
    'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr',
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe',
    'Cs Ba . Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn',
    'Fr Ra . Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og',
    '. . La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu .',
    '. . Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr .',
  ]);
});
