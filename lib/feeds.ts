import { getTrending, trendingInCategory, withPages } from "./github";
import { withTrends } from "./history";
import { asset } from "./site";
import { CATEGORIES, findCategory, findLanguage, LANGUAGES } from "./taxonomy";
import type { Feed, Range } from "./types";

/**
 * Every list on the site is also published as a static JSON file under /data/,
 * so open tabs can pick up a fresh build without reloading the page.
 *
 *   trending-daily | trending-weekly | trending-monthly
 *   lang-<slug>-daily | lang-<slug>-weekly
 *   cat-<slug>
 */
export const LANG_RANGES: Range[] = ["daily", "weekly"];

export function allFeedKeys(): string[] {
  return [
    "trending-daily",
    "trending-weekly",
    "trending-monthly",
    ...LANGUAGES.flatMap((l) => LANG_RANGES.map((r) => `lang-${l.slug}-${r}`)),
    ...CATEGORIES.map((c) => `cat-${c.slug}`),
  ];
}

export const feedUrl = (key: string) => asset(`/data/${key}.json`);

export async function loadFeed(key: string): Promise<Feed | null> {
  const feed = await loadRaw(key);
  return feed ? withTrends(feed) : null;
}

async function loadRaw(key: string): Promise<Feed | null> {
  let m = key.match(/^trending-(daily|weekly|monthly)$/);
  if (m) return withPages(await getTrending(m[1] as Range));
  m = key.match(/^lang-([a-z0-9-]+)-(daily|weekly)$/);
  if (m) {
    const lang = findLanguage(m[1]);
    return lang ? withPages(await getTrending(m[2] as Range, lang.gh)) : null;
  }
  m = key.match(/^cat-([a-z0-9-]+)$/);
  if (m) {
    const cat = findCategory(m[1]);
    return cat ? withPages(await trendingInCategory(cat)) : null;
  }
  return null;
}
