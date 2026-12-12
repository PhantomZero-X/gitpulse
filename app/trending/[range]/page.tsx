import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TrendingView from "@/components/TrendingView";
import { loadFeed } from "@/lib/feeds";
import { topNames } from "@/lib/seo";
import { abs, OG_IMAGE } from "@/lib/site";
import { RANGE_LABEL } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ range: "weekly" }, { range: "monthly" }];
}

type Props = { params: Promise<{ range: string }> };

async function resolve(params: Props["params"]) {
  const { range } = await params;
  if (range !== "weekly" && range !== "monthly") notFound();
  const feed = (await loadFeed(`trending-${range}`))!;
  return { range, feed } as const;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { range, feed } = await resolve(params);
  const title = `Trending GitHub repositories ${RANGE_LABEL[range]}`;
  return {
    title,
    description: `The most-starred rising GitHub repositories ${RANGE_LABEL[range]}: ${topNames(feed.repos)} and more.`,
    alternates: { canonical: abs(`/trending/${range}`) },
    openGraph: { title, url: abs(`/trending/${range}`), images: [OG_IMAGE] },
  };
}

export default async function RangePage({ params }: Props) {
  const { range, feed } = await resolve(params);
  return (
    <TrendingView
      title={`Trending on GitHub ${RANGE_LABEL[range]}`}
      intro={`Repositories ranked by stars gained ${RANGE_LABEL[range]}, across every language.`}
      feed={feed}
      feedKey={`trending-${range}`}
      range={range}
      base=""
      path={`/trending/${range}`}
    />
  );
}
