# The site on a phone

**Status: a prototype, to be decided.** It is on the branch `feat/phone` and not on the live site.

The site is made for a large screen. There, map, facts and decay chain stand side by side, and the pointer explains
everything. That stays the primary version; new features are designed for it first.

## What is wrong with the same page on a phone

- The page is almost four screens long. The decay chain, the heart of it, is at the end, and only its first five of 15
  steps fit.
- The three rows of controls and the map fill the first screen; what the chosen nuclide is comes below that.
- 3340 nuclides on 390 pixels are too small to tap, and nothing rests on them to explain itself.

![Ten screens of the prototype](phone.webp)

## The idea: one thing at a time

A phone is for looking something up and for reading a story, not for an overview. So the same content is on three
pages, with a bar at the bottom:

| Page | What it holds | Instead of |
| --- | --- | --- |
| Nuclide | isotopes of the element in a row, facts, the **decay chain from top to bottom**, the element | panel, strip, arrow keys |
| Map | the map on the whole screen; a tap names the nuclide at the bottom, *View* opens it | hovering |
| Explore | tours and areas as lists, and what the large screen offers, with a button that sends the link there | menus in the header |

A tour has its card below the map instead of on it. Timeline and nerd mode are left to the large screen; a link to a
nuclide, an area or a tour's area works on both.

## Alternatives

1. **Leave it**: no work, but the first impression on a phone is poor, and links are mostly opened there.
2. **Three pages** (this prototype): about 250 lines, no second site; everything it shows comes from the same modules.
3. **Only a notice** "please open on a computer": honest, but sends most visitors away.
4. **A site or app of its own**: best fit, but everything would have to be kept up twice.

I recommend 2.

## Still open

- Swiping between isotopes; the page in the browser's history, so that Back leads from the nuclide to the map.
- Settings and the areas under "Even nerdier", for those who come from `/nerd`.
- Whether the map should open in 2D, close to the chosen nuclide, instead of the periodic table.
- Trying it on real devices; so far only Chrome's emulation of an iPhone 14 was used. Tablets keep the present layout.
