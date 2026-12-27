import { s } from './dom.ts';

const PATHS: Record<string, string> = {
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5',
  help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.800v.1M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19',
  dice: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M8.500 8.500v.1M15.500 8.500v.1M12 12v.1M8.500 15.500v.1M15.500 15.500v.1',
  nerd: 'M2.5 9l1.5-3M21.5 9L20 6M2.5 9h7.5v3a3.75 3.75 0 0 1-7.5 0zM14 9h7.5v3a3.75 3.75 0 0 1-7.5 0zM10 10.5h4',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 6v12M6 12h12',
  minus: 'M6 12h12',
  all: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
const SOLID: Record<string, string> = {
  play: 'M8 5.500v13l11-6.500z',
  pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z',
  step: 'M5 5.500v13l9-6.500zM16 5.500h3v13h-3z',
  back: 'M19 5.500v13l-9-6.500zM5 5.500h3v13H5z',
  stop: 'M6.500 6.500h11v11h-11z',
};

export const icon = (name: string): SVGSVGElement =>
  s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, SOLID[name] ? s('path', { d: SOLID[name], class: 'solid' }) : s('path', { d: PATHS[name]! }));
