import type { Texts } from '../content/texts.ts';
import type { Step, Tour } from '../content/tours.ts';
import type { Lang } from '../model/format.ts';
import { h } from './dom.ts';

interface Host {
  texts(): Texts;
  lang(): Lang;
  show(step: Step): void;
  onEnd(): void;
}

/** Leads through a tour, one card for each stop. */
export class Guide {
  readonly #cards: HTMLElement;
  readonly #host: Host;
  #tour: Tour | null = null;
  #at = 0;

  constructor(cards: HTMLElement, host: Host) {
    this.#cards = cards;
    this.#host = host;
  }

  get isOpen(): boolean {
    return this.#tour !== null;
  }

  start(tour: Tour): void {
    this.#tour = tour;
    this.#go(0);
  }

  end(): void {
    if (!this.#tour) return;
    this.#tour = null;
    this.#cards.replaceChildren();
    this.#host.onEnd();
  }

  #go(at: number): void {
    this.#at = at;
    // The card first: it changes how much room the map has.
    this.render();
    this.#host.show(this.#tour!.steps[at]!);
    this.#cards.querySelector<HTMLElement>('.main')?.focus();
  }

  render(): void {
    if (!this.#tour) return;
    const { steps, title, sources } = this.#tour;
    const [texts, lang] = [this.#host.texts(), this.#host.lang()];
    const last = this.#at === steps.length - 1;
    this.#cards.replaceChildren(
      h(
        'article',
        { class: 'card tour', 'aria-live': 'polite' },
        h('span', { class: 'kind' }, `${title[lang]} · ${texts.stepOf(this.#at + 1, steps.length)}`),
        h('p', {}, steps[this.#at]![lang]),
        last && h('small', {}, `${texts.sources}: `, sources.flatMap(([name, url], i) => [i ? ' · ' : '', h('a', { href: url, target: '_blank', rel: 'noreferrer' }, name)])),
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'main', onclick: () => (last ? this.end() : this.#go(this.#at + 1)) }, last ? texts.end : texts.on),
          this.#at > 0 && h('button', { class: 'quiet', onclick: () => this.#go(this.#at - 1) }, texts.previous),
          !last && h('button', { class: 'quiet', onclick: () => this.end() }, texts.end),
        ),
      ),
    );
  }
}
