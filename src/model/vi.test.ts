import { expect, it } from 'vitest';
import { Keys } from './vi.ts';

const type = (text: string, keys = new Keys()) => [...text].map((key) => keys.press(key, 0)).at(-1);

it('moves, with a number before it if wanted', () => {
  expect(type('h')).toEqual({ does: 'move', by: [-1, 0], count: 1 });
  expect(type('10k')).toEqual({ does: 'move', by: [0, 1], count: 10 });
  expect(type('99999l')).toMatchObject({ count: 999 });
  expect(type('3b')).toEqual({ does: 'element', by: -3 });
  expect(type('2u')).toEqual({ does: 'undo', count: 2 });
});

it('goes along the isotopes, and knows the keys of the ASCII view', () => {
  expect(type('3n')).toEqual({ does: 'mass', by: 3 });
  expect(type('N')).toEqual({ does: 'mass', by: -1 });
  expect(['i', 'K', 'y'].map((key) => type(key))).toEqual([{ does: 'describe' }, { does: 'describe' }, { does: 'copy' }]);
});

it('goes to the ends, or to an element by its number', () => {
  expect(type('gg')).toEqual({ does: 'isotope', end: 'first', count: null });
  expect(type('G')).toEqual({ does: 'isotope', end: 'last', count: null });
  expect(type('92G')).toMatchObject({ count: 92 });
  expect(type('92gg')).toMatchObject({ count: 92 });
});

it('leaves alone what it does not know, and forgets what came before', () => {
  expect(type('0')).toBeNull();
  expect(type('x')).toBeNull();
  const keys = new Keys();
  expect(type('5x', keys)).toBeNull();
  expect(type('l', keys)).toMatchObject({ count: 1 });
  expect(type('gx', keys)).toBeNull();
  expect(type('g', keys)).toBe('more');
});

it('does not wait for ever for the rest', () => {
  const keys = new Keys();
  keys.press('5', 0);
  expect(keys.press('l', 3000)).toMatchObject({ count: 1 });
  keys.press('g', 4000);
  expect(keys.press('g', 9000)).toBe('more');
});
