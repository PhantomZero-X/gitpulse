import type { Metadata } from "next";
import TrendingView, { MiniList } from "@/components/TrendingView";
import { loadFeed } from "@/lib/feeds";
import { fmt } from "@/lib/format";
import { topNames } from "@/lib/seo";
import { abs, SITE_DESCRIPTION } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const feed = await loadFeed("trending-daily");
  const top = feed ? topNames(feed.repos) : "";
  return {
    alternates: { canonical: abs("/") },
    description: top ? `Trending on GitHub today: ${top} and more. ${SITE_DESCRIPTION}` : SITE_DESCRIPTION,
  };
}

export default async function Home() {
  const [feed, ai] = await Promise.all([loadFeed("trending-daily"), loadFeed("cat-ai")]);
  // Fail the build instead of publishing an empty homepage; Pages keeps serving the last good one.
  if (!feed || !feed.repos.length) throw new Error(`Trending fetch failed: ${feed?.error ?? "no data"}`);
  return (
    <TrendingView
      title="Trending on GitHub today"
      intro="The repositories collecting the most stars right now, across every language. Star counts update live while you watch."
      feed={feed}
      feedKey="trending-daily"
      range="daily"
      base=""
      path="/"
      aside={
        <MiniList
          title="Hot in AI"
          href="/category/ai/"
          repos={(ai?.repos ?? []).slice(0, 6)}
          label={(r) => (r.periodStars !== null ? `+${fmt(r.periodStars)}` : "")}
        />
      }
    />
  );
}
