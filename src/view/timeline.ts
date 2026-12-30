import { ELEMENTS } from '../content/elements.ts';
import events from '../content/events.json';
import type { Texts } from '../content/texts.ts';
import type { Lang } from '../model/format.ts';
import { firstYear, LAST_YEAR, type History } from '../model/history.ts';
import type { Settings } from '../settings.ts';
import { elementFacts } from './details.ts';
import { h, rebuild, s } from './dom.ts';
import { icon } from './icons.ts';
import { articleOf, preview } from './preview.ts';
import { withTerms } from './terms.ts';

type Event_ = (typeof events)[number];
type Kind = 'science' | 'nobel' | 'world';

const MARK: Record<Kind, string> = { science: 'blue-soft', nobel: 'yellow-soft', world: 'magenta-soft' };

/** Milliseconds: for a year in which nothing happens, for an event, and for an element's card. */
const PAUSE = { year: 90, event: 2600, element: 6000 };

interface Host {
  settings(): Settings;
  texts(): Texts;
  history(): History;
  onYear(year: number): void;
  onPlay(): void;
  change(settings: Partial<Settings>): void;
}

/** The slider with the years, and what is told while they pass. */
export class Timeline {
  year = LAST_YEAR;
  readonly #host: Host;
  readonly #root: HTMLElement;
  readonly #cards: HTMLElement;
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** Elements whose card is still to come in this year. `null` among them: all known since antiquity. */
  #waiting: (number | null)[] = [];
  #waitingFor = '';
  #slider = h('input', { type: 'range' });
  #label = h('b', {});
  #count = h('span', { class: 'count' });
  #button = h('button', { class: 'round' });
  #today = h('button', { class: 'quiet today' });

  constructor(root: HTMLElement, cards: HTMLElement, host: Host) {
    this.#root = root;
    this.#cards = cards;
    this.#host = host;
    this.#slider.addEventListener('input', () => {
      this.#host.onPlay();
      this.pause();
      this.#waiting = [];
      this.#go(Number(this.#slider.value));
      this.#tell();
    });
    this.#button.addEventListener('click', () => (this.isPlaying ? this.pause() : this.play()));
    this.#today.addEventListener('click', () => {
      this.stop();
      this.#button.focus({ preventScroll: true });
    });
  }

  get isPlaying(): boolean {
    return this.#timer !== undefined;
  }

  render(): void {
    const { history, scheme: _, ...settings } = this.#host.settings();
    const texts = this.#host.texts();
    const first = firstYear(history);
    // Other settings have other stops.
    if (this.#waitingFor !== history + settings.stops) this.#waiting = [];
    this.#waitingFor = history + settings.stops;
    this.#slider.min = String(first);
    this.#slider.max = String(LAST_YEAR);
    this.#slider.setAttribute('aria-label', texts.timeLabel);
    this.#today.textContent = texts.today;
    this.#today.title = texts.todayTip;
    const marks = events
      .filter(({ kind, year }) => settings[kind as Kind] && year >= first)
      .map(({ kind, year }) => {
        const row = ['science', 'nobel', 'world'].indexOf(kind);
        return s('rect', { x: ((year - first) / (LAST_YEAR - first)) * 1000 - 1, y: row * 3, width: 2.4, height: 2.6, fill: `var(--palette-${MARK[kind as Kind]})` });
      });
    rebuild(this.#root, [
      this.#button,
      this.#label,
      this.#today,
      h('div', { class: 'track' }, this.#slider, s('svg', { viewBox: '0 0 1000 9', preserveAspectRatio: 'none', class: 'marks', 'aria-hidden': 'true' }, marks)),
      this.#count,
    ]);
    this.#go(Math.max(first, this.year));
    this.#showButton();
  }

  #showButton(): void {
    const { playHistory, pauseHistory } = this.#host.texts();
    this.#button.replaceChildren(icon(this.isPlaying ? 'pause' : 'play'));
    this.#button.setAttribute('aria-label', this.isPlaying ? pauseHistory : playHistory);
    this.#button.title = this.isPlaying ? pauseHistory : playHistory;
  }

  #go(year: number): void {
    this.year = year;
    const texts = this.#host.texts();
    const { elements, nuclides } = this.#host.history().count(year);
    const name = year === firstYear('elements') ? texts.before : String(year);
    this.#slider.value = String(year);
    this.#slider.setAttribute('aria-valuetext', name);
    this.#label.textContent = name;
    this.#today.classList.toggle('away', year >= LAST_YEAR);
    this.#count.textContent = texts.counted(elements, nuclides);
    this.#host.onYear(year);
  }

  play(): void {
    this.#host.onPlay();
    const first = firstYear(this.#host.settings().history);
    if (this.year >= LAST_YEAR) this.#enter(first);
    else this.#wait(0);
    this.#showButton();
  }

  pause(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#showButton();
  }

  /** Ends the playing and shows everything again. */
  stop(): void {
    this.pause();
    this.#waiting = [];
    this.#cards.replaceChildren();
    this.#go(LAST_YEAR);
  }

  #wait(milliseconds: number): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#next(), milliseconds / Number(this.#host.settings().years));
  }

  #next(): void {
    if (this.#waiting.length) return this.#showElement();
    if (this.year >= LAST_YEAR) {
      this.pause();
      return;
    }
    this.#enter(this.year + 1);
  }

  #enter(year: number): void {
    this.#go(year);
    const { stops } = this.#host.settings();
    const isNew = this.#tell();
    const elements = stops ? (this.#host.history().stops.get(year) ?? []) : [];
    const ancient = elements.filter((z) => ELEMENTS[z]!.year === null && year === firstYear('elements'));
    this.#waiting = [...(ancient.length ? [null] : []), ...elements.filter((z) => !ancient.includes(z))];
    if (this.#waiting.length) this.#showElement();
    else this.#wait(isNew ? PAUSE.event : PAUSE.year);
  }

  #eventsOf(year: number): Event_[] {
    const settings = this.#host.settings();
    return events.filter((event) => event.year === year && settings[event.kind as Kind]);
  }

  /** Shows this year's events; without any, the last ones stay for a while. Returns whether there are new ones. */
  #tell(): boolean {
    const lang = this.#host.settings().lang;
    const texts = this.#host.texts();
    const found = this.#eventsOf(this.year);
    const shown = this.#cards.querySelector<HTMLElement>('[data-year]');
    this.#cards.querySelector('.element')?.remove();
    if (!found.length) {
      if (this.year === LAST_YEAR || (shown && Math.abs(Number(shown.dataset.year) - this.year) > 12)) this.#cards.replaceChildren();
      return false;
    }
    this.#cards.replaceChildren(
      ...found.map((event) => {
        const card = h(
          'article',
          { class: 'card', 'data-year': event.year },
          this.#cross(() => card.remove()),
          h('span', { class: 'kind', style: `border-left:0.6rem solid var(--palette-${MARK[event.kind as Kind]});padding-left:0.5rem` }, `${event.year} · ${texts.kinds[event.kind as Kind]}`),
          h('h2', {}, event[lang].title),
          h('p', {}, withTerms(event[lang].text, lang)),
          this.#preview(event.article),
          h('small', {}, h('a', { href: event.source, target: '_blank', rel: 'noreferrer' }, new URL(event.source).hostname.endsWith('wikipedia.org') ? 'Wikipedia' : texts.eventSource)),
        );
        return card;
      }),
    );
    return true;
  }

  /** Whoever opens the text wants to read it: the years wait. */
  #preview(article: string): HTMLElement | false {
    const { previews, lang } = this.#host.settings();
    return previews && preview(article, this.#host.texts(), lang, { onread: () => this.pause() });
  }

  #showElement(): void {
    const z = this.#waiting.shift()!;
    const texts = this.#host.texts();
    const lang: Lang = this.#host.settings().lang;
    const ancient = this.#host.history().stops.get(this.year)?.filter((item) => ELEMENTS[item]!.year === null) ?? [];
    const card = h(
      'article',
      { class: 'card element' },
      this.#cross(() => this.skip() || card.remove()),
      ...(z === null
        ? [h('h2', {}, texts.known), h('p', {}, ancient.map((item) => ELEMENTS[item]!.name[lang]).join(', '))]
        : [
            h('span', { class: 'kind' }, String(this.year)),
            h('h2', {}, h('b', {}, ELEMENTS[z]!.symbol), ELEMENTS[z]!.name[lang]),
            h('dl', {}, elementFacts(z, texts, lang)),
            this.#preview(articleOf(z)),
          ]),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'quiet', onclick: () => this.skip() || this.play() }, texts.goOn),
        h('button', { class: 'quiet', onclick: () => { this.#host.change({ stops: false }); this.skip(true); } }, texts.noStops),
      ),
    );
    this.#cards.querySelector('.element')?.remove();
    this.#cards.prepend(card);
    this.#wait(PAUSE.element);
  }

  /** Goes on at once; `all` leaves out the other elements of this year as well. Returns whether there was a stop. */
  skip(all = false): boolean {
    if (!(this.isPlaying || all) || !this.#cards.querySelector('.element')) return false;
    if (all) this.#waiting = [];
    if (!this.#waiting.length) this.#cards.querySelector('.element')!.remove();
    if (this.isPlaying) this.#wait(0);
    return true;
  }

  /** Closes one card; the year stays. */
  #cross(onclick: () => void): HTMLElement {
    return h('button', { class: 'icon shut', 'aria-label': this.#host.texts().close, onclick }, icon('close'));
  }

  /** While the years rest, takes all cards away, but stays at the year. Returns whether there were any. */
  dismiss(): boolean {
    const cards = this.#cards.querySelectorAll('.card:not(.tour)');
    if (this.isPlaying || !cards.length) return false;
    this.#waiting = [];
    cards.forEach((card) => card.remove());
    return true;
  }

  /** What the cards say has changed its language. */
  clear(): void {
    this.#cards.replaceChildren();
  }
}

