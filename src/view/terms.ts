import { termsIn, type Seen } from '../content/glossary.ts';
import type { Lang } from '../model/format.ts';
import { h } from './dom.ts';

export const wikipedia = (article: string, lang: Lang): string => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(article.replaceAll(' ', '_'))}`;

/** A text whose technical terms are explained when hovered over, and lead to Wikipedia. */
export const withTerms = (text: string, lang: Lang, seen?: Seen): (Node | string)[] =>
  termsIn(text, lang, seen).map((part) =>
    typeof part === 'string'
      ? part
      : h('a', { class: 'term', href: wikipedia(part.entry.article, lang), target: '_blank', rel: 'noreferrer', 'data-tip': part.entry.text, 'aria-description': part.entry.text }, part.word),
  );
