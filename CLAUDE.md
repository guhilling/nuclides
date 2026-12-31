# CLAUDE.md

The shared rules (branches, pull requests, reviews, `/doc`, issues, TDD) come from
[conventions](https://github.com/guhilling/conventions/blob/main/plugins/conventions/rules.md). This file holds what is
particular here, and wins where the two differ.

## About

An interactive chart of nuclides for **nuclides.hilling.it**: a static site for curious people, schools and students, in
German and English. No server, no tracking; visits are counted from access logs without addresses. The repository is in English and public; the licence is
Apache-2.0, and `NOTICE` lists what keeps other terms.

## Rules

- **Pull requests** are squash-merged. On GitHub, `main` is protected against deletion and force pushes
  and takes changes only through a pull request (Gunnar, 2026-12-31); its checks are not required, so look at them before merging.
  `.githooks/pre-push` refuses pushes to `main` sooner (`git config core.hooksPath .githooks` once per clone).
- **Each property has one means of expression** (Gunnar, 2026-12-27): colour = decay mode, switchable; height in 3D = half-life,
  switchable; divided tile = several decay modes by share; glowing lines = the chosen nuclide's decay chain.
- **Extras are switches**, and where there are fundamentally different ways to show something, both exist and the visitor
  chooses (Gunnar, 2026-12-27).
- **Colours** come from [design](https://github.com/guhilling/design): the page by role (`--color-<role>`, theme `hilling`), the tiles
  by palette step. Never a value of our own.
- **Never correct data silently**: see `doc/data.md`.
- **Every text exists in both languages**; a test fails otherwise. Statements of fact in the texts are checked against a source.
- Infrastructure is applied by Gunnar only.

## Commands

`npm run dev`, `npm test`, `npm run check`, `npm run build`, `npm run test:e2e` (against the build, in Chrome),
`npm run data` (after changing anything in `data/`), `npm run previews` (texts and pictures from Wikipedia, `doc/data.md`), then `npm run ascii` (the pictures in characters), `npm run card` (the picture beside a link to the site).
