import type { Texts } from '../content/texts.ts';
import type { Link, Tour } from '../content/tours.ts';
import type { Lang } from '../model/format.ts';
import { momentAt, type Moment } from '../model/tour.ts';
import { h } from './dom.ts';

interface Host {
  texts(): Texts;
  lang(): Lang;
  /** `isNew`: the step names something to highlight, begins a stop or is gone back to; `plays`: it plays the decay. */
  show(moment: Moment, isNew: boolean, plays: boolean): void;
  onEnd(): void;
  /** Offers the other tours. */
  more(): void;
}

/** Leads through a tour: one card for each stop, to which every step adds a thought. */
export class Guide {
  readonly #cards: HTMLElement;
  readonly #host: Host;
  #tour: Tour | null = null;
  #at = 0;
  #card = h('article');

  constructor(cards: HTMLElement, host: Host) {
    this.#cards = cards;
    this.#host = host;
  }

  get isOpen(): boolean {
    return this.#tour !== null;
  }

  start(tour: Tour): void {
    this.#tour = tour;
    this.#at = 0;
    this.#go(0);
  }

  end(): void {
    if (!this.#tour) return;
    this.#tour = null;
    this.#cards.replaceChildren();
    this.#host.onEnd();
  }

  #go(at: number): void {
    const isBack = at < this.#at;
    this.#at = at;
    // The card first: it changes how much room the map has.
    this.render();
    const { steps } = this.#tour!;
    const { goesOn, mark, way, whole, play } = steps[at]!;
    this.#host.show(momentAt(steps, at), isBack || !goesOn || Boolean(mark || way || whole), play === true);
    this.#cards.querySelector<HTMLElement>('.main')?.focus();
  }

  render(): void {
    if (!this.#tour) return;
    const { steps, title, sources, reading, watch } = this.#tour;
    const [texts, lang] = [this.#host.texts(), this.#host.lang()];
    const { stop, stops, begin } = momentAt(steps, this.#at);
    const last = this.#at === steps.length - 1;
    const links = (label: string, all: Link[]) =>
      h('small', {}, `${label}: `, all.flatMap(([name, url], i) => [i ? ' · ' : '', h('a', { href: url, target: '_blank', rel: 'noreferrer' }, name)]));
    // Within a stop the card stays, and only what is new appears, and is read out.
    const isSame = this.#cards.contains(this.#card) && this.#card.dataset.stop === `${title[lang]} ${stop}`;
    if (!isSame) {
      this.#card = h('article', { class: 'card tour', 'data-stop': `${title[lang]} ${stop}` }, h('div'), h('div', { class: 'thoughts', 'aria-live': 'polite' }), h('div'));
      this.#cards.replaceChildren(this.#card);
    }
    const [top, thoughts, foot] = [...this.#card.children] as [HTMLElement, HTMLElement, HTMLElement];
    const label = texts.stepOf(stop, stops);
    top.replaceChildren(h('span', { class: 'kind' }, `${title[lang]} · ${label}`), h('progress', { max: steps.length, value: this.#at + 1, 'aria-label': label }));
    const shown = this.#at - begin + 1;
    while (thoughts.childElementCount > shown) thoughts.lastElementChild!.remove();
    for (const step of steps.slice(begin + thoughts.childElementCount, this.#at + 1)) thoughts.append(h('p', {}, step[lang]));
    foot.replaceChildren(
      ...(last ? [links(texts.sources, sources), links(texts.reading, reading[lang]), links(texts.watch, watch[lang])] : []),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'main', onclick: () => (last ? this.end() : this.#go(this.#at + 1)) }, last ? texts.end : texts.on),
        this.#at > 0 && h('button', { class: 'quiet', onclick: () => this.#go(this.#at - 1) }, texts.previous),
        last ? h('button', { class: 'quiet', onclick: () => { this.end(); this.#host.more(); } }, texts.moreTours) : h('button', { class: 'quiet', onclick: () => this.end() }, texts.end),
      ),
    );
  }
}
