import file from '../data/previews.json';
import { ELEMENTS } from '../content/elements.ts';
import { ARTICLES, type Previews } from '../content/previews.ts';
import type { Texts } from '../content/texts.ts';
import type { Lang } from '../model/format.ts';
import { h } from './dom.ts';

const previews: Previews = file;
const urls = import.meta.glob<string>('../previews/*.jpg', { eager: true, query: '?url', import: 'default' });
const urlOf = (name: string) => urls[`../previews/${name}.jpg`]!;

/** Who wrote an article: its history, which the German Wikipedia asks for as the list of its authors. */
export const authorsOf = (url: string): string => `${url}${url.includes('?') ? '&' : '?'}action=history`;

/** The name of a picture's file in Commons, which is its title. */
export const titleOf = (source: string): string => decodeURIComponent(source.replace(/^.*\/File:/, '')).replaceAll('_', ' ');

/** The title of an element's English article. */
export const articleOf = (z: number): string => ARTICLES[ELEMENTS[z]!.name.en] ?? ELEMENTS[z]!.name.en;

const away = (href: string, text: string, title: string | null = null) => h('a', { href, title, target: '_blank', rel: 'noreferrer' }, text);

/**
 * The picture and the first sentences of an article in Wikipedia, both from this site: the visitor's browser asks
 * Wikipedia for nothing. `onread` makes the text wait until it is asked for, and is called then. `caption` tells what
 * the picture shows; its author and licence are always there.
 */
export function preview(name: string, texts: Texts, lang: Lang, { onread, caption = true }: { onread?: () => void; caption?: boolean } = {}): HTMLElement {
  const { picture, ...articles } = previews[name]!;
  const article = articles[lang] ?? articles.en;
  const title = `Wikipedia: ${article.title}`;
  const body = [
    h('p', { lang: articles[lang] ? null : 'en' }, article.text),
    h('small', {}, away(article.url, texts.readOn), ' · ', away(authorsOf(article.url), texts.authors), ' · ', texts.excerpt, ' ', away('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')),
  ];
  return h(
    'div',
    { class: 'preview' },
    picture &&
      h(
        'figure',
        {},
        h('img', {
          src: urlOf(picture.file),
          srcset: `${urlOf(picture.file)} 1x, ${urlOf(`${picture.file}@2x`)} 2x`,
          width: picture.width,
          height: picture.height,
          alt: picture.shows?.[lang] ?? texts.pictureOf(article.title),
          loading: 'lazy',
        }),
        h('figcaption', {}, caption && picture.shows && h('span', {}, picture.shows[lang]), away(picture.source, texts.picture, titleOf(picture.source)), `: ${picture.author || texts.unknown}, `, picture.licenceUrl ? away(picture.licenceUrl, picture.licence) : picture.licence, `, ${texts.scaled}`),
      ),
    onread
      ? h('details', { ontoggle: (event: Event) => (event.target as HTMLDetailsElement).open && onread() }, h('summary', {}, title), body)
      : h('div', {}, h('strong', {}, title), body),
  );
}
