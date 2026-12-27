import { expect, it } from 'vitest';
import { placeOf } from './table-scene.ts';

it.each([
  [1, 0, 0], [2, 17, 0], [5, 12, 1], [10, 17, 1], [21, 2, 3], [26, 7, 3], [56, 1, 5], [57, 2, 7.35], [71, 16, 7.35], [72, 3, 5], [82, 13, 5], [92, 5, 8.35], [104, 3, 6], [118, 17, 6],
])('puts element %d in its group and period', (z, column, row) => expect(placeOf(z)).toEqual([column, row]));

it('gives every element a place of its own', () => {
  expect(new Set(Array.from({ length: 119 }, (_, z) => placeOf(z).join())).size).toBe(119);
});
