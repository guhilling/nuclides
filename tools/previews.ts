/** What tools/build-previews.ts decides about texts, authors and licences from Wikipedia and Commons. */

/** Licences that ask for no more than the author's name, the licence and a link; none that wants its full text beside the picture. */
const LICENCES = [/^cc0\b/i, /^cc by(-sa)? \d/i, /^public domain$/i, /^pdm/i, /^fal$/i, /^no restrictions$/i, /^ogl/i, /^kogl type 1$/i];

export const isUsable = (licence: string): boolean => LICENCES.some((known) => known.test(licence));

/** Commons' reasons for the public domain that hold in one country only, and need not in Germany, where the site is made. */
const ELSEWHERE = /^PD([ -](Sweden|Italy|France|RU|AM)\b| US (not renewed|no notice))/;

/** Why a picture may not be free in Germany; `null` where nothing speaks against it. `categories` as Commons gives them. */
export const doubtOf = (categories: string): string | null => categories.split('|').find((category) => ELSEWHERE.test(category)) ?? null;

/** The author's name: what the author asks for, unless it is no name but a licence, as with some old templates. */
export const authorOf = (attribution: string, artist: string): string => (/^(gfdl|cc[ -]by.*)$/i.test(attribution) ? '' : attribution) || artist;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#039': "'", '#39': "'", '#160': ' ' };

/** The words of a piece of HTML, for a name in a line of text. */
export function plain(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&([a-z]+|#\d+);/g, (all, name: string) => ENTITIES[name] ?? all)
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:)])/g, '$1')
    .trim()
    .replace(/\( +/g, '(')
    .replace(/ ?\((talk|Website)\)/g, '')
    .replace(/^User:/, '')
    // Commons gives an unknown author twice.
    .replace(/^(.+) \1$/, '$1')
    .replace(/^(unknown( author)?|unspecified|not mentioned)$/i, '');
}

/** What an article's opening has in brackets: dates of life stay, short remarks too; pronunciation and word history go. */
function bracket(content: string): string {
  const parts = content.split(';').map((part) => part.trim()).filter((part) => part && !/^,|:$|^(oder|or)$/.test(part));
  const life = parts.filter((part) => /^[*†]|\d{4} – .*\d{4}/.test(part));
  const kept = life.length ? life : /^[ ,]/.test(content) || parts.join('; ').length > 40 ? [] : parts;
  return kept.length ? ` (${kept.join('; ')})` : '';
}

/** The first sentences up to a length, but at least one. */
export function shorten(text: string, lang: string, length = 260): string {
  const clean = text
    .replace(/[\u200b\u2060\ufeff\u00ad]/g, '')
    .replace(/,? ?(auch:? )?\[[^\]]*\]/g, '')
    .replace(/ \/[^/ ]*[^\x00-\x7f][^/ ]*\/(?= )/g, '')
    .replace(/(\p{L}|\d)(jul|greg)\./gu, '$1 $2.')
    .replace(/\s+/g, ' ')
    .replace(/ ?\(((?:[^()]|\([^()]*\))*)\)/g, (_, content: string) => bracket(content))
    .replace(/ ([,.;])/g, '$1')
    .trim();
  const sentences: string[] = [];
  for (const { segment } of new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(clean)) {
    // "in der 7. Periode", "J. J. Thomson": not the end of a sentence.
    if (sentences.length && /(\b\d{1,2}|(?<!\p{L})\p{L}|\b(St|Dr|bzw|ca|Jr|geb|engl|jul|greg))\.\s*$/u.test(sentences.at(-1)!)) sentences.push(sentences.pop()! + segment);
    else sentences.push(segment);
  }
  let result = sentences[0]!;
  for (const sentence of sentences.slice(1)) {
    if ((result + sentence).trim().length > length) break;
    result += sentence;
  }
  return result.trim();
}
