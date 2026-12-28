import type { Texts } from '../content/texts.ts';
import { OPTIONS } from '../settings.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import photo from '../photos/gunnar-hilling.webp';

const HOMEPAGE = 'https://hilling.it';
const CODE = 'https://github.com/guhilling/nuclides';

const away = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

/** Whose site this is, and where to find more: the same in the footer and in the window about the site. */
const credits = (texts: Texts): (Node | string)[] => ['© 2026 Gunnar Hilling', away(HOMEPAGE, 'hilling.it'), away(CODE, texts.about.code)];

export const footer = (texts: Texts, open: () => void, hide: () => void): Node[] => [
  ...credits(texts).map((part) => h('span', {}, part)),
  h('button', { class: 'plain', onclick: open }, texts.about.title),
  h('button', { class: 'icon', 'aria-label': texts.about.hide, 'data-tip': texts.about.hide, onclick: hide }, icon('close')),
];

/** `show` brings the footer back; `null` while it is there. */
export function about(texts: Texts, close: () => void, show: (() => void) | null): Node[] {
  const { about: t } = texts;
  return [
    h('div', { class: 'row' }, h('h2', { id: 'about-title' }, t.title), h('button', { class: 'icon', 'aria-label': texts.close, onclick: close }, icon('close'))),
    h('p', {}, t.purpose),
    h('h3', {}, t.viewsTitle),
    h('ul', {}, OPTIONS.view.map((view) => h('li', {}, h('b', {}, `${texts.views[view]}:`), ` ${t.views[view]}`))),
    h(
      'div',
      { class: 'me' },
      h('img', { src: photo, alt: 'Gunnar Hilling', width: 384, height: 480 }),
      h(
        'div',
        {},
        h('p', {}, `${t.me} `, away(HOMEPAGE, t.more)),
        h('p', {}, `${t.feedback} `, away(`${CODE}/issues`, t.issues), ` ${t.or} `, h('a', { href: '/impressum.html' }, t.contact), '.'),
      ),
    ),
    h('p', {}, t.licence),
    h('p', { class: 'credits' }, credits(texts).map((part) => h('span', {}, part)), h('a', { href: '/impressum.html' }, texts.imprint), h('a', { href: '/datenschutz.html' }, texts.privacy)),
    ...(show ? [h('p', {}, h('button', { class: 'quiet', onclick: show }, t.show))] : []),
  ];
}
