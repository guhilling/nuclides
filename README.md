# nuclides

An interactive chart of nuclides: which nuclides exist, how they decay, how long they last, and where their decay chains
lead. For curious people, schools and students, in German and English.

**[Open the chart: nuclides.hilling.it](https://nuclides.hilling.it)**

[![The chart in 3D with the decay chain of uranium-238](doc/screenshots/space.webp)](https://nuclides.hilling.it/?view=space&lang=en#U-238)

*Every column is a nuclide, its colour the way it decays, its height the half-life. Below: how uranium-238 becomes lead.*

## What there is to see

| | |
| --- | --- |
| [![A tour's card beside the chart](doc/screenshots/tour.webp)](https://nuclides.hilling.it/?lang=en) | [![The nuclides used in medicine, highlighted on the chart](doc/screenshots/medicine.webp)](https://nuclides.hilling.it/?view=flat&lang=en&area=medicine) |
| **Tours** tell short stories step by step, such as radon in the cellar, the age of a find, or how the Sun burns. | **Areas** pick out the nuclides of one subject: medicine, nuclear fuel, telling the age, where gold is made and more. |
| [![The periodic table with the isotopes of each element](doc/screenshots/table.webp)](https://nuclides.hilling.it/?view=table&lang=en#Pb-206) | [![Binding energy per nucleon plotted against the mass number](doc/screenshots/plot.webp)](https://nuclides.hilling.it/nerd?view=plot&lang=en#Fe-56) |
| **The periodic table** shows the isotopes of every element, and where a stable nuclide comes from. | **The nerd mode** plots any two properties against each other, and has many more settings. |

A timeline also shows which nuclides were known in which year. The site is static and does not track its visitors.

## Join in

You need not write code, or be a physicist. Open an issue, in English or German:

- **[Suggest an improvement](https://github.com/guhilling/nuclides/issues/new?title=Improvement:%20)**: what is missing, hard to understand or awkward to use?
- **[Suggest a story](https://github.com/guhilling/nuclides/issues/new?title=Story:%20)**: which subject deserves an area like *Medicine*, or a tour like *Radon in the
  cellar*? A few words on what makes it interesting are enough; nuclides and sources help.
- **[Report a mistake](https://github.com/guhilling/nuclides/issues/new?title=Correction:%20)**: in the data, the texts or the translations. Corrections of nuclear data
  need a source ([the data](doc/data.md)).
- **[Give feedback](https://github.com/guhilling/nuclides/issues/new?title=Feedback:%20)**: has the chart helped you, in class, while studying or just out of curiosity? I
  would like to hear about it.

Pull requests are welcome, too.

## Running it yourself

You need Node.js 24 or later.

```sh
npm ci
npm run dev
```

- [The data](doc/data.md): where it comes from, its terms and our corrections
- [How the site is made](doc/design.md): views, alternatives, code
- [Deployment](doc/deployment.md): infrastructure, first set-up, costs
- [Rules for working here](CLAUDE.md)

## Licence

Apache-2.0, see [LICENSE](LICENSE). Whoever passes it on keeps the author's name in [NOTICE](NOTICE). The nuclear data, the
excerpts from Wikipedia and the pictures keep their own licences, which NOTICE lists.
