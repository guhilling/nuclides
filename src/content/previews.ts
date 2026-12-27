export interface Picture {
  /** In src/previews, without the ending: `<file>.jpg` and `<file>@2x.jpg`. */
  file: string;
  width: number;
  height: number;
  /** What there is to see, where it is not the article's subject itself. */
  shows: { de: string; en: string } | null;
  /** Empty where unknown, in the public domain only. */
  author: string;
  licence: string;
  /** Empty for the public domain. */
  licenceUrl: string;
  source: string;
}

export interface Article {
  title: string;
  text: string;
  url: string;
}

/** `de` is `null` where only the English Wikipedia has an article. */
export type Preview = { de: Article | null; en: Article; picture: Picture | null };

/** By the title of the English article. */
export type Previews = Record<string, Preview>;

/** Elements whose English article has another title than their name. */
export const ARTICLES: Record<string, string> = { Mercury: 'Mercury (element)' };
