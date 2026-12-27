# The data

All nuclear data comes from **NUBASE2020**:

> F.G. Kondev, M. Wang, W.J. Huang, S. Naimi, G. Audi: *The NUBASE2020 evaluation of nuclear physics
> properties*, Chinese Physics C 45, 030001 (2021), [doi:10.1088/1674-1137/abddae](https://doi.org/10.1088/1674-1137/abddae)

`data/nubase_4.mas20.txt` is the file the paper came with, unchanged, from the
[Atomic Mass Data Center](https://www-nds.iaea.org/amdc/) at the IAEA, fetched on 27 December 2026.
`npm run data` turns it into `src/data/nuclides.json`, which the site uses; a test fails while the two do not match.

## Terms

The paper is open access under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (Crossref's record of the
DOI, version of record), so the data may be shown and adapted as long as the source is named. The site names it on the
page itself and says that the data was adapted.

Two articles on the *Karlsruhe Nuclide Chart*, both CC BY 4.0, describe that chart: the 10th edition
([doi:10.1051/epjn/2019004](https://doi.org/10.1051/epjn/2019004), 2019) and its history up to the 11th
([doi:10.1051/epjn/2024009](https://doi.org/10.1051/epjn/2024009), 2024). Neither is a table of data, and none of our numbers
come from them. The black upper part for nuclides as old as the Earth follows their example.

They also served as a cross-check on 27 December 2026:

- The thorium-232 and actinium-225 series agree with ours step by step, and so do the decays of the other nuclides
  looked up.
- Most half-lives agree to two or three digits. The largest difference is caesium-135, with 1.33 million years here and
  2.3 million in the 10th edition. Double beta decays differ by up to a fifth: tellurium-128 and -130.
- Of the 47 nuclides new in the 10th edition, 44 are here. Ni-54m lives for less than a millisecond, and Cl-29m and Ar-30m
  are not in NUBASE.

## What is kept

- All 3558 ground states. 218 of them have no year of discovery: they have **never been observed**, and their
  properties are predicted. The site says so.
- Isomers that live for at least a millisecond, with NUBASE's letters: `m` and `n`, and `p`, `q`, `r`, `x` where there are
  more. What medicine calls Lu-177m is Lu-177p there. Isomers marked `non-exist`, which later work refuted, are left out.
  Th-229m is kept although it lives for 7 microseconds only, because of the nuclear clock.
- `<`, `>`, `~`, `#` (from systematics) and `?` (expected, never measured), so that an estimate stays recognisable.

## How shares are read

`src/model/chart.ts` turns the shares into branches that add up to 1:

- NUBASE counts what follows a beta decay twice: in `B-=100;B-n=7.1`, the 7.1 % are part of the 100 %. `EC` and `e+`
  are the two parts of `B+`.
- What is missing from 100 % goes to the first mode without a measured share, and is marked as **assumed**: Ir-170 has
  5.2 % alpha decay measured, so the other 94.8 % are assumed to be beta plus. A beta decay is assumed only if it goes
  downhill in energy.
- An upper limit (`<`) counts only where nothing else explains the rest.

## Corrections

`data/corrections.json` lists every value that differs from NUBASE, with its reason. The build stops if the original
value is not what the correction expects, so none outlives its reason.

It also says which level a decay leads to where NUBASE does not and it matters: the uranium-238 series runs through the
isomer Pa-234m, caesium-137 through Ba-137m, molybdenum-99 through Tc-99m.
