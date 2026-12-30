# How the site is made

A static page: Vite, TypeScript, two canvases and no framework. Everything runs in the browser from one JSON file
(`doc/data.md`).

## What is shown how

| Property | Shown by | Can be changed to |
| --- | --- | --- |
| Most frequent decay | colour of the tile | half-life, year of discovery, binding energy |
| Several kinds of decay | divided tile, from 3 % on | undivided |
| As old as the Earth, though radioactive | black upper half, as in the Karlsruhe chart | left out |
| Never observed | pale tile | hidden |
| Half-life | height in 3D, pillars in the periodic table | energy above the most stable isobar (valley of stability); squares |
| Decay chain | glowing lines, and a diagram below | amounts over time |
| Probability of a way | width of its line; saturation shows the half-life | the other way round |

Where there are fundamentally different ways to show something, both exist and are a setting. `src/settings.ts` lists all
settings with their values; each can also be set by the address, such as `?view=table&lang=en#U-235`.

- **Opening:** dark, with the periodic table, and one of the four long decay series plays, chosen by chance: uranium-238,
  uranium-235, thorium-232 or neptunium-237. Then the map is free again. A link to a nuclide shows that one instead;
  the setting `intro` and the browser's wish for less motion leave the playing out. The first visit begins with the tour
  *Periodic table and chart of nuclides: why two maps?* instead, unless the address names a nuclide, an area or a setting,
  or the browser asks for less motion: then the site opens quietly, as before.
  A visit is the first as long as the browser has no stored settings (`isFirstVisit`); they are stored with the first
  change of one, and when a tour ends.
- **Playing a decay:** *flow* sends light down all branches at once and lets it wait the longer, the longer a nuclide
  lives, on a logarithmic scale between the shortest and the longest half-life of the chain, so that the quicker of two
  branches is quicker; *swarm* lets 100 atoms decay by chance.
- **Timeline:** stable nuclides, and those as old as the Earth such as uranium-238, come up *with their element* (from 1650) or *in the year they were told apart* (from
  1896). It stops at each element that has stable nuclides, 80 in all, until *Continue* is pressed or six seconds have passed. Every card has a
  cross; while the years rest, a press on the map takes all cards away. Both keep the year; *Today* beside it shows everything again.
- **Tours:** short stories (`src/content/tours.ts`), the first three for people who are just interested. Each stop selects a
  nuclide and can change settings and play the decay. *Next* adds one thought at a time to the stop; those before it stay
  as easy to read. Each step can name what to highlight (`mark`: nuclides, elements or all stable ones): the rest gets
  weaker, except in 3D, and the 2D chart moves closer to it, clear of the card. It can also point at a part of the page
  (`point`). What a step does not name stays from the one before (`src/model/tour.ts`). At a stable nuclide, the decays
  that lead to it are left out. The last step names the sources and, for each language, something to read that is not
  only Wikipedia, and a video: for every tour one of *Periodic Videos* (University of Nottingham, in English), so that they
  belong together, and for the first three in German also one of *musstewissen Chemie*. The tours on gold, the Sun and the nuclear
  clock have others, as that series does not cover how gold is made, fusion or the clock. They are links and never embedded,
  so that YouTube learns nothing of visitors who do not follow them. The strip of film beside them is our own drawing:
  the videos' pictures and YouTube's logo would need permission. Numbers without a source come from the chart's own data.
- **Technical terms** (`src/content/glossary.ts`): in tours, areas, the panel and the timeline's cards, a term such as
  *proton* is underlined with dots, explained in a sentence of our own when hovered over or reached by Tab, and a link to
  its article in Wikipedia; once per card or panel. Without a mouse, a tap opens the article. Excerpts from Wikipedia stay as they are.
- **Wikipedia:** the panel shows a picture and the first sentences of the element's article. Once the
  pointer has rested on another nuclide for a second, that one's stand at the lower right of the map, or at the left
  where they would cover it, and the panel has none again until the next click. The timeline's
  cards show the same of their event's article (`article` in `events.json`); opening the text there stops the years. All
  of it is on the site itself (`doc/data.md`), so visitors' browsers ask nobody else for anything. The setting
  `previews` turns it off.
- **Modes:** the normal mode is at `/`, the nerd mode at `/nerd`, the same page. The normal mode offers only the view,
  the language, light or dark, the legend, and the chain or the amounts below the map (`PLAIN` in `src/settings.ts`); every
  other setting has its default there, unless the address asks for it. The nerd mode adds the settings, the colours, the areas under "Even nerdier", and in the panel
  binding energy, spin, isomers and where else a nuclide comes from; keys as in vi, and the plot. The normal mode also calls beta plus and electron capture
  just "beta plus" where the data does not tell them apart. The mode chosen with the button is remembered in the
  browser, so `/` leads back to it.
- **Pointer and choice:** what the pointer is on gets its name at once; the panel, the chain and the article follow after
  a second's rest. The chosen nuclide, and its element in the periodic table, has an orange rim and a glow behind the
  tiles. Some tiles are orange too; the dark edge around the rim sets it off from them. Where its decays end is marked in
  the same way in green (`goal`). While someone walks through the nuclides with the arrow keys, the chain below turns grey
  and follows only after two seconds on the same one.
- **The chain below** is never scrolled on a large screen: the map gives it the height it needs, down to 40 percent of the page, and
  only then is the chain drawn smaller (`roomForChain`). Narrow pages scroll as a whole.
- **Whose site it is** stands in the footer, which can be hidden, and with the site's purpose in the window that the button beside
  the help opens (`src/view/about.ts`). The legal notice and the privacy policy stay in sight when the footer is hidden.
- **Origin:** a stable nuclide has no chain, so the ways that lead to it take its place (`Chart.waysTo`), dashed on the map
  and played by the same button. Each goes back to a nuclide as old as the Earth, or else up to five of the most frequent
  decays; all ways would be hundreds. In areas with arrows they are left out, as reactions matter there.
- **Legend:** over the free corner of the chart, or the gap in the periodic table; the button at the bottom left shows and
  hides it. It gives way to cards, and wherever it would cover tiles, until asked for. Whatever the pointer rests on, in the
  legend, on a line, arrow or star of the map, or on a sign of the chain below, is explained (`src/view/explain.ts`).
- **Contrast:** text has at least 4.5 to 1 and the colours of the nuclides 3 to 1 against what is behind them
  (WCAG 2.2); where a colour alone does not reach that, the tile gets a rim (`rimOn` in `src/view/colours.ts`), once it is large
  enough to show one. Predicted nuclides are weaker on purpose. What a filter
  leaves out keeps its colour, but weaker. What is outside a chosen area is grey and small: in the periodic table, columns
  and rows without anything of the area are narrower, which leaves more room for it. The nuclides of an area with at
  most 40 get a bright rim, and so do their elements in the periodic table. What belongs only to the chain of the chosen
  nuclide keeps its colours, but is smaller (`isMinor`). What is not discovered yet is grey. The cards of the timeline and the tours have the panel's grey and a bright
  rim, to stand out from the map. The menus are the page's own (`src/view/picker.ts`), because the system's follow its
  colours instead of the page's.
- **One play button:** beside the half-life; it plays and pauses. What happens stands beside the title of the decay
  chain. So does the space bar, except in text, menus and panels, and on a control reached by Tab. With the map or the button focused, the arrows
  left and right go step by step, and Esc ends it.
- **Keys as in vi:** only in the nerd mode, with a switch in the settings (`vi`), as single letters can get in the way of speech
  control. `src/model/vi.ts` turns keys into commands, `obey` in `main.ts` carries them out; `?` lists them. `u` has a memory of its
  own instead of the browser's, which only keeps choices and would lead away from the site at its beginning.
- **Colours:** both modes start with the kinds of decay. What else the nerd mode's selection offers lasts until the page is left.
- **Search engines** read the title, description, keywords and structured data in `index.html`, in both languages, as the page has
  one address for both. The title there stays until a nuclide is chosen. `public/` has `robots.txt` and `sitemap.xml`.
- **Plot:** a view of the nerd mode (`src/view/plot-scene.ts`) that shows any two properties against each other (`properties.ts`), with
  examples to begin with. It is a scene like the others, so the chain, areas, search and keys work there too; the arrow keys go to
  neighbours on the chart. The points hardly grow with the zoom, so that those close together come apart. Energies to remove a nucleon and of decays are worked out from the masses in the data. With bars, the
  plot stands in space, without perspective, so that lengths can be compared: to the front one more property, to the back another,
  or a single one with its sign. Only the chosen element or area has bars, and the axes show just its range, as thousands of
  bars would hide each other. Energies share one scale.
- **ASCII:** a way to show the views of the nerd mode in characters (`src/view/ascii-scene.ts`), on black as on a terminal. It is a
  scene as well. The periodic table has two characters for each element, and an element's isotopes appear below it once it has been
  chosen for half a second; the arrows go from element to element, `n` and `N` along the isotopes. The chart has one character for
  each nuclide and moves along with the choice, the plot keeps its axes. 3D has no such form. The description opens with a key and
  closes with the next step; its pictures are worked out beforehand (`npm run ascii`) and loaded only when it opens. A picture on a
  white ground is turned to its negative, as white would be the densest character of all.
- **Text files:** `/txt/Tc-99`, `/txt/Tc`, `/txt/table`, `/txt/chart` and `/txt/help` (`src/text/files.ts`), written after the build.
  Each holds both languages, so that an address needs no language.
- **Areas:** a selection beside the colours highlights an area, such as an element group, a decay chain, medicine or
  halo nuclei, and moves closer to it. A bar above the map says what it is about and what each notable nuclide is there
  for. Where an area is about reactions, such as fusion in the Sun, `route` draws them as arrows, as the chart's own lines
  only know decays; they give way while a decay plays. Such an area has a tour of its own (`area` and `way` in `tours.ts`) that draws the arrows
  one after the other and explains them. The areas are in `src/content/areas.ts`; `?area=medicine` links to one. Choosing a
  nuclide outside the area ends it, except in a tour or with the arrow keys.
- **Periodic table:** each tile, backed in blue or grey and with a rim (`CARDS` in `src/view/colours.ts`), holds
  the element's isotopes, the lightest first. Decays to the right run above, those to the left below. The neutron is no element: it
  stands beside hydrogen, into which it decays, only while it is chosen.
- **Legal notice:** `impressum.html`, derived from hilling.it's, which names the same operator, but with a section of its
  own on copyright and licences; keep that in step with `NOTICE`. The privacy policy is `datenschutz.html`, also derived from hilling.it's, in German only like that one. It says that nothing is recorded: change it
  before anything is.

## Code

- `src/model/` calculates and knows nothing of the page: decays and chains (`chart.ts`), half-lives in words
  (`format.ts`), search, playback times, amounts over time, history.
- `src/view/` draws. A `Scene` (`scene.ts`) arranges the nuclides; the chart (2D and 3D) and the periodic table are
  scenes. Chains, playback, search and timeline only ask a scene where a nuclide is, and so work in all of them.
- `src/content/` holds the texts, elements, historic events and tours, each in German and English.
- `src/main.ts` holds the state and connects it all.

**Amounts over time** (`amounts.ts`) solves the decay equations nuclide by nuclide, on a time axis in steps of 2 %. What
flows in counts as changing evenly within a step and is then integrated exactly, which stays stable even where
half-lives differ by thirty orders of magnitude. The tests compare it with the exact solution for two steps.

**Colours for everyone:** the tile colours "easy to tell apart" are tested for the three kinds of colour blindness
(`src/view/colours.test.ts`). Like every setting that changes colours, they last until the page is loaded or the mode
changed again, so that both modes start alike; the address `/nerd?tiles=contrast` leads to them directly.

## Content

The years and discoverers of the elements were compared with Wikipedia's *Discovery of chemical elements* on
27 December 2026; where discovery and publication are a year apart, either may stand here. Every historic event names its
source. The texts
about elements and the tours were checked for facts on the same day, but not yet by a physicist.

On that day, the colour and place of all 3558 tiles in the drawn chart were also read back from the picture and compared
with the NUBASE file by a separate program; all agreed.
