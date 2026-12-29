import { s } from './dom.ts';

const PATHS: Record<string, string> = {
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800',
  auto: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 4v16M14 5v14M16 6.500v11M18 8.500v7',
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5',
  help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.800v.1M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19',
  about: 'M12 11v6M12 7.400v.1M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19',
  close: 'M6 6l12 12M18 6L6 18',
  atom: 'M12 11v2M12 7c5.500 0 10 2.200 10 5s-4.500 5-10 5-10-2.200-10-5 4.500-5 10-5M7.700 9.500c2.700-4.800 6.900-7.600 9.300-6.200s2.100 6.400-.7 11.200-6.900 7.600-9.300 6.200-2.100-6.400.7-11.200',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  compass: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19M16 8l-2.500 5.500L8 16l2.500-5.500z',
  plus: 'M12 6v12M6 12h12',
  minus: 'M6 12h12',
  terminal: 'M5 7l5 5-5 5M12.500 17.500H19',
  all: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
const SOLID: Record<string, string> = {
  dark: 'M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z',
  play: 'M8 5.500v13l11-6.500z',
  pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z',
};

/** A strip of film with the sign for playing, drawn for this site: a link leads to a video. */
export const film = (): SVGSVGElement => {
  const holes = [2.9, 18.9].flatMap((x) => [5.2, 9, 12.8, 16.6].map((y) => `M${x} ${y}v2.2h2.2v-2.2z`)).join('');
  return s(
    'svg',
    { viewBox: '0 0 24 24', class: 'film', 'aria-hidden': 'true' },
    s('path', { 'fill-rule': 'evenodd', d: `M3.5 3h17A2.500 2.500 0 0 1 23 5.500v13a2.500 2.500 0 0 1-2.500 2.500h-17A2.500 2.500 0 0 1 1 18.500v-13A2.500 2.500 0 0 1 3.500 3zM7.600 4.600h8.800a.8.8 0 0 1 .8.8v13.200a.8.8 0 0 1-.8.8H7.600a.8.8 0 0 1-.8-.8V5.400a.8.8 0 0 1 .8-.8z${holes}` }),
    s('path', { class: 'go', d: 'M9.600 8.200v7.600l5.800-3.800z' }),
  );
};

export const icon = (name: string): SVGSVGElement =>
  s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, SOLID[name] ? s('path', { d: SOLID[name], class: 'solid' }) : s('path', { d: PATHS[name]! }));
