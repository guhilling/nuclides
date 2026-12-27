# The site on a phone

The site is made for a large screen. There, map, facts and decay chain stand side by side, and the pointer explains
everything. That stays the primary version; new features are designed for it first.

## What was wrong with the same page on a phone

- The page was almost four screens long. The decay chain, the heart of it, was at the end, and only its first five of 15
  steps fitted.
- The three rows of controls and the map filled the first screen; what the chosen nuclide is came below that.
- 3340 nuclides on 390 pixels are too small to tap, and nothing rests on them to explain itself.

![Ten screens on a phone](phone.webp)

## The idea: one thing at a time

A phone is for looking something up and for reading a story, not for an overview. So the same content is on three
pages, with a bar at the bottom:

| Page | What it holds | Instead of |
| --- | --- | --- |
| Nuclide | isotopes of the element in a row, facts, the **decay chain from top to bottom**, the element | panel, strip, arrow keys |
| Map | the map on the whole screen; a tap names the nuclide at the bottom, *View* opens it | hovering |
| Explore | tours and areas as lists, and what the large screen offers, with a button that sends the link there | menus in the header |

A tour has its card below the map instead of on it. Timeline and nerd mode are left to the large screen; a link to a
nuclide, an area or a tour's area works on both. Who comes by a link to `/nerd` gets its settings and areas, and a way
out of it.

## How it behaves

- **What counts as a phone**: a window up to 40rem wide, or a touch screen held sideways that is at most 30rem high.
  The query is in `style.css` and once more in `main.ts`; both have to say the same. Tablets have the layout of narrow
  windows.
- **Swiping** on the nuclide page leads to the isotope beside. A swipe from the edge is left to the browser, whose own
  way back it is.
- **Back** leads through the pages, each at the place it was left. A search from another page, a tour, and swiping do not
  add steps of their own: Back from a tour leads to the list it was chosen from.
- **The decay plays** in the chain, and the page moves along until a finger moves it.
- **The map** opens with the periodic table, as everywhere. In 2D and 3D it opens close to the chain, because all
  nuclides at once are too small for a finger. In the periodic table, a tap on an element chooses its main isotope while
  the isotopes are too small to be told apart.
- **Room**: the text of an area takes at most 45 % of the height and scrolls. During a tour only map and card are
  there; held sideways, they stand side by side.

## Alternatives

1. Leave it: no work, but links are mostly opened on phones, and the first impression was poor.
2. **Three pages** (chosen): no second site; everything it shows comes from the same modules.
3. Only a notice "please open on a computer": honest, but sends most visitors away.
4. A site or app of its own: best fit, but everything would have to be kept up twice.

## Checking it

The tests *on a phone* in `e2e/site.spec.ts` run in Chrome's emulation. Safari's engine differs where it matters here
(height of the window, touch, history), so look at larger changes in the iOS simulator as well:

```sh
xcrun simctl boot "iPhone 17e" && open -a Simulator
xcrun simctl openurl booted http://localhost:4173/
```
