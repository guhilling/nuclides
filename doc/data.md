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

## Wikipedia

`npm run previews` writes `src/data/previews.json` and `src/previews/` for all elements and historic events. Look at the
result before committing it: articles and pictures change every day.

- **Texts:** the first sentences of the German and the English article, CC BY-SA 4.0. Pronunciation and longer
  remarks in brackets are left out; the site calls them shortened excerpts.
- **Pictures:** the English article's first picture, else the German one's, from Wikimedia Commons. `data/previews.json`
  names another file where the element itself, its glow, its use or its namesake can be seen better, with a caption in
  both languages, and an author where Commons gives none that can be read. It can
  also name the German article, or `null` where the linked one is about something else.
- **Licences:** only those for which naming author and licence is enough (`tools/previews.ts`): public domain, CC0, CC BY,
  CC BY-SA, Free Art License and the like. The GFDL alone, "Attribution" with a notice of its own (Los Alamos), and
  the "fair use" pictures of the English Wikipedia are not used.
- **Public domain in Germany:** some pictures are in the public domain in one country only, such as press photographs in
  Sweden, stamps in Russia, or American ones whose copyright was not renewed. The tool refuses them (`doubtOf`), unless
  `data/previews.json` says under `rights` why the picture is free in Germany too. All pictures were gone through on
  2026-12-27.
- **Named beside each excerpt:** the article, its history as the list of its authors, the licence, and that it is
  shortened. **Beside each picture:** the author, the licence, its page on Commons, and that it is scaled down.
- **Sizes:** at most 330 pixels, and 660 for screens of high resolution. The full pictures are not kept; each links to its
  page on Commons.
- Wikimedia allows few requests from unnamed programs: the tool asks for 20 articles at once, waits between requests, and
  keeps the answers in `node_modules/.cache/previews`. Delete that folder to get everything afresh.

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
