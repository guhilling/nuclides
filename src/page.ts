/** The pages of text only: the same look as the chart, in the scheme the visitor chose there. */
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/source-sans-3';
import '@guhilling/design/palette.css';
import '@guhilling/design/themes.css';
import '@guhilling/design/layout.css';
import './style.css';
import { isNerd, load } from './settings.ts';

const { scheme } = load(isNerd());
if (scheme === 'auto') delete document.documentElement.dataset.scheme;
else document.documentElement.dataset.scheme = scheme;
