import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrendingView from "./TrendingView";
import { LANG_RANGES, loadFeed } from "@/lib/feeds";
import { topNames } from "@/lib/seo";
import { abs, OG_IMAGE } from "@/lib/site";
import { findLanguage } from "@/lib/taxonomy";
import { RANGE_LABEL, type Range } from "@/lib/types";

export async function resolveLang(slug: string, rangeSeg?: string) {
  const lang = findLanguage(slug);
  const range: Range = rangeSeg === undefined ? "daily" : (rangeSeg as Range);
  if (!lang || !LANG_RANGES.includes(range) || (rangeSeg !== undefined && range === "daily")) notFound();
  const feed = (await loadFeed(`lang-${lang.slug}-${range}`))!;
  const path = `/lang/${lang.slug}${range === "daily" ? "" : `/${range}`}`;
  return { lang, range, feed, path };
}

export async function langMetadata(slug: string, rangeSeg?: string): Promise<Metadata> {
  const { lang, range, feed, path } = await resolveLang(slug, rangeSeg);
  const title = `Trending ${lang.name} repositories ${RANGE_LABEL[range]}`;
  return {
    title,
    description: `The fastest-rising ${lang.name} projects on GitHub ${RANGE_LABEL[range]}${feed.repos.length ? `: ${topNames(feed.repos)} and more` : ""}.`,
    alternates: { canonical: abs(path) },
    openGraph: { title, url: abs(path), images: [OG_IMAGE] },
  };
}

export async function LangView({ slug, rangeSeg }: { slug: string; rangeSeg?: string }) {
  const { lang, range, feed, path } = await resolveLang(slug, rangeSeg);
  return (
    <TrendingView
      title={`Trending ${lang.name} ${RANGE_LABEL[range]}`}
      intro={`${lang.name} repositories ranked by stars gained ${RANGE_LABEL[range]}.`}
      feed={feed}
      feedKey={`lang-${lang.slug}-${range}`}
      range={range}
      ranges={LANG_RANGES}
      base={`/lang/${lang.slug}`}
      path={path}
      activeLang={lang.slug}
    />
  );
}
