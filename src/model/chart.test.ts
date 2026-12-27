import { describe, expect, it } from 'vitest';
import file from '../data/nuclides.json';
import { build } from '../../tools/build-data.ts';
import { containedIn, stepOf } from './decay.ts';
import { Chart } from './chart.ts';
import type { NuclideFile } from './load.ts';

const chart = new Chart(file as unknown as NuclideFile);
const get = (id: string) => chart.get(id)!;
const chain = (id: string) => chart.mainChain(get(id)).map((nuclide) => nuclide.id).join(' ');
const branches = (id: string) => chart.branches(get(id)).map(({ mode, to, share }) => [mode, to?.id ?? null, Number(share.toFixed(4))]);

it('src/data/nuclides.json is current (npm run data)', () => {
  expect(file).toEqual(JSON.parse(JSON.stringify(build())));
});

describe('the four decay series, as the literature has them', () => {
  it.each([
    ['U-238', 'U-238 Th-234 Pa-234m U-234 Th-230 Ra-226 Rn-222 Po-218 Pb-214 Bi-214 Po-214 Pb-210 Bi-210 Po-210 Pb-206'],
    ['U-235', 'U-235 Th-231 Pa-231 Ac-227 Th-227 Ra-223 Rn-219 Po-215 Pb-211 Bi-211 Tl-207 Pb-207'],
    ['Th-232', 'Th-232 Ra-228 Ac-228 Th-228 Ra-224 Rn-220 Po-216 Pb-212 Bi-212 Po-212 Pb-208'],
    ['Np-237', 'Np-237 Pa-233 U-233 Th-229 Ra-225 Ac-225 Fr-221 At-217 Bi-213 Po-213 Pb-209 Bi-209 Tl-205'],
  ])('%s', (id, expected) => {
    expect(chain(id)).toBe(expected);
  });
});

describe('branches', () => {
  it('splits by share', () => {
    expect(branches('Bi-212')).toEqual([['B-', 'Po-212', 0.6405], ['A', 'Tl-208', 0.3594], ['B-A', 'Pb-208', 0.0001]]);
  });

  it('takes delayed neutrons out of the beta share they are part of', () => {
    const [first, second] = branches('I-137');
    expect(first![1]).toBe('Xe-137');
    expect(second![1]).toBe('Xe-136');
    expect((first![2] as number) + (second![2] as number)).toBeCloseTo(1, 3);
  });

  it('counts capture and positrons once', () => {
    expect(branches('Na-22')).toEqual([['B+', 'Ne-22', 1]]);
  });

  it('goes through an isomer where that is known', () => {
    expect(branches('Cs-137')).toEqual([['B-', 'Ba-137m', 0.944], ['B-', 'Ba-137', 0.056]]);
    expect(chain('Mo-99')).toBe('Mo-99 Tc-99m Tc-99 Ru-99');
  });

  it('ends at fission', () => {
    expect(branches('Fm-258')[0]).toEqual(['SF', null, 1]);
  });

  it('leaves the unmeasured rest open instead of blowing up a small measured share', () => {
    expect(chart.branches(get('Ir-170'))).toMatchObject([
      { mode: 'B+', share: expect.closeTo(0.948), assumed: true },
      { mode: 'A', share: expect.closeTo(0.052), assumed: false },
    ]);
    expect(chart.branches(get('Re-169'))[0]).toMatchObject({ mode: 'B+', assumed: true });
  });

  it('uses both of a pair of limits', () => {
    expect(chart.branches(get('Np-230')).map(({ mode, assumed }) => [mode, assumed])).toEqual([['B+', true], ['A', false]]);
  });

  it('does not take a share of zero for a measured way', () => {
    expect(chart.branches(get('O-28'))).toMatchObject([{ mode: '2n', assumed: true }]);
  });

  it('assumes no beta decay that would go uphill in energy', () => {
    expect(chart.branches(get('Bi-214m'))).toMatchObject([{ mode: 'IT', to: get('Bi-214'), assumed: true }]);
  });

  it('knows both ways of holmium-164, which NUBASE misprints', () => {
    expect(chart.branches(get('Ho-164')).map(({ to }) => to?.id)).toEqual(['Dy-164', 'Er-164']);
  });

  it('finds a way for everything that decays, except where NUBASE lists none', () => {
    const none = chart.all.filter((nuclide) => !nuclide.stable && !chart.branches(nuclide).length);
    expect(none.filter((nuclide) => nuclide.decays.some((decay) => decay.share !== 0)).map(({ id }) => id)).toEqual([]);
  });

  it('marks an assumed way', () => {
    const guess = chart.ground.find((nuclide) => nuclide.decays.length && nuclide.decays.every((decay) => decay.share === null))!;
    expect(chart.branches(guess)).toMatchObject([{ share: 1, assumed: true }]);
  });

  it('always adds up to 1', () => {
    for (const nuclide of chart.all) {
      const sum = chart.branches(nuclide).reduce((total, { share }) => total + share, 0);
      if (chart.branches(nuclide).length) expect(sum, nuclide.id).toBeCloseTo(1, 9);
    }
  });
});

describe('flow', () => {
  it('brings all atoms of thorium-232 to lead-208, by both ways', () => {
    const { reached, edges } = chart.flow(get('Th-232'), 1e-3);
    expect(reached.get(get('Pb-208'))).toBeCloseTo(1, 3);
    expect(edges.filter(({ to }) => to?.id === 'Pb-208').map(({ from }) => from.id).sort()).toEqual(['Po-212', 'Tl-208']);
  });

  it('never goes round in a circle, whatever the nuclide', () => {
    for (const nuclide of chart.all) {
      const { nuclides, edges, reached } = chart.flow(nuclide);
      const place = new Map(nuclides.map((item, index) => [item, index]));
      for (const { from, to } of edges) if (to) expect(place.get(to)!, `${from.id} to ${to.id}`).toBeGreaterThan(place.get(from)!);
      for (const amount of reached.values()) expect(amount).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});

it('no part of a decay is larger than the whole', () => {
  const wrong = chart.all.filter(({ decays }) =>
    decays.some(({ mode, share }) => {
      const whole = decays.find((other) => other.mode === containedIn(mode));
      return share !== null && whole?.relation === '=' && whole.share !== null && share > whole.share * 1.001;
    }),
  );
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

it('every measured decay leads to a nuclide in the data', () => {
  const missing = chart.all.flatMap((nuclide) =>
    nuclide.decays
      .filter((decay) => decay.share !== null && decay.relation !== '<')
      .filter(({ mode }) => {
        const step = stepOf(mode);
        return step && !chart.at(nuclide.z + step.dz, nuclide.n + step.dn).length;
      })
      .map(({ mode }) => `${nuclide.id} ${mode}`),
  );
  expect(missing).toEqual([]);
});

describe('looking back', () => {
  it('goes back along the ways that lead to a nuclide', () => {
    // Ways back: to what is as old as the Earth, or a few steps along the most frequent decays.
    const lead = chart.waysTo(get('Pb-206'));
    expect(lead.nuclides[0]!.id).toBe('U-238');
    expect(lead.nuclides.at(-1)!.id).toBe('Pb-206');
    const place = (x: { id: string }) => lead.nuclides.findIndex(({ id }) => id === x.id);
    for (const { from, to } of lead.edges) expect(place(from), from.id).toBeLessThan(place(to!));
    expect(chart.waysTo(get('Kr-80')).edges.map(({ from, to }) => `${from.id} ${to!.id}`)).toEqual(expect.arrayContaining(['Rb-80 Kr-80', 'Br-80 Kr-80', 'Sr-80 Rb-80']));
    expect(chart.waysTo(get('H-1'), ({ z }) => z > 0).edges).toEqual([]);
  });

  it('knows what decays into lead-208', () => {
    expect(chart.parents(get('Pb-208')).map(({ from }) => from.id)).toEqual(expect.arrayContaining(['Tl-208', 'Po-212', 'Bi-208']));
  });

  it('finds all that end in lead-206, and nothing else', () => {
    const basin = chart.basin(get('Pb-206'));
    expect(basin).toContain(get('U-238'));
    for (const nuclide of chart.all) expect(basin.has(nuclide), nuclide.id).toBe(chart.mainChain(nuclide).includes(get('Pb-206')));
  });
});
