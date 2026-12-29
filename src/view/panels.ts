import type { Texts } from '../content/texts.ts';
import { TOURS, type Tour } from '../content/tours.ts';
import { stopsOf } from '../model/tour.ts';
import type { Lang } from '../model/format.ts';
import { OPTIONS, PANEL, type Key, type Settings } from '../settings.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';

const head = (title: string, texts: Texts, close: () => void) =>
  h('div', { class: 'row' }, h('h2', {}, title), h('button', { class: 'icon', 'aria-label': texts.close, onclick: close }, icon('close')));

export function settingsPanel(settings: Settings, texts: Texts, change: (settings: Partial<Settings>) => void, reset: () => void, close: () => void): Node[] {
  const control = (key: Key) => {
    if (typeof OPTIONS[key][0] === 'boolean') {
      return h('input', { type: 'checkbox', role: 'switch', class: 'switch', name: key, checked: settings[key] === true, onchange: (event: Event) => change({ [key]: (event.target as HTMLInputElement).checked }) });
    }
    return h(
      'select',
      { name: key, onchange: (event: Event) => change({ [key]: (event.target as HTMLSelectElement).value }) },
      OPTIONS[key].map((option) => h('option', { value: option, selected: settings[key] === option }, texts.options[`${key}.${option}`])),
    );
  };
  return [
    head(texts.settingsLabel, texts, close),
    ...Object.entries(PANEL).flatMap(([group, keys]) => [
      h('h3', {}, texts.groups[group as keyof typeof PANEL]),
      ...keys.map((key) => h('label', {}, texts.settings[key], control(key))),
    ]),
    h('p', {}, h('button', { class: 'quiet', onclick: reset }, texts.reset)),
  ];
}

export function toursPanel(texts: Texts, lang: Lang, start: (tour: Tour) => void, close: () => void): Node[] {
  return [
    head(texts.tours, texts, close),
    h('p', {}, texts.toursIntro),
    h('ul', { class: 'tours' }, TOURS.map((tour) => h('li', {}, h('button', { onclick: () => start(tour) }, h('strong', {}, tour.title[lang]), h('small', {}, texts.steps(stopsOf(tour.steps).length)))))),
  ];
}

export function helpPanel(texts: Texts, close: () => void, hasVi: boolean): Node[] {
  const { help } = texts;
  return [
    head(help.title, texts, close),
    ...help.body.map((text) => h('p', {}, text)),
    ...(hasVi ? [h('h3', { id: 'vi-keys' }, help.keysTitle), h('dl', { class: 'keys' }, help.keys.flatMap(([keys, text]) => [h('dt', {}, keys!.split(' ').map((key) => h('kbd', {}, key))), h('dd', {}, text!)]))] : []),
    h('h3', {}, help.sources),
    h('p', {}, `${help.data} F.G. Kondev, M. Wang, W.J. Huang, S. Naimi, G. Audi, Chinese Physics C 45, 030001 (2021), `, h('a', { href: 'https://doi.org/10.1088/1674-1137/abddae' }, 'doi:10.1088/1674-1137/abddae'), ', ', h('a', { href: 'https://creativecommons.org/licenses/by/3.0/' }, help.licence), '.'),
    h('p', {}, help.wikipedia),
    h('p', {}, help.warning),
    h('p', {}, help.privacy),
  ];
}
