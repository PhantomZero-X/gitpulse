import type { Metadata } from "next";
import Link from "next/link";
import TrendingView, { MiniList } from "@/components/TrendingView";
import { loadFeed } from "@/lib/feeds";
import { fmt, fmtFull } from "@/lib/format";
import { topNames } from "@/lib/seo";
import { abs, SITE_DESCRIPTION } from "@/lib/site";
import { CATEGORIES } from "@/lib/taxonomy";
import { pageSet } from "@/lib/github";
import { getDropped } from "@/lib/history";
import type { Repo } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const feed = await loadFeed("trending-daily");
  const top = feed ? topNames(feed.repos) : "";
  return {
    alternates: { canonical: abs("/") },
    description: top ? `Trending on GitHub today: ${top} and more. ${SITE_DESCRIPTION}` : SITE_DESCRIPTION,
  };
}

const utcTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default async function Home() {
  const [feed, weekly, monthly, ai, dropped, pages] = await Promise.all([
    loadFeed("trending-daily"),
    loadFeed("trending-weekly"),
    loadFeed("trending-monthly"),
    loadFeed("cat-ai"),
    getDropped(6),
    pageSet(),
  ]);
  // Fail the build instead of publishing an empty homepage; Pages keeps serving the last good one.
  if (!feed || !feed.repos.length) throw new Error(`Trending fetch failed: ${feed?.error ?? "no data"}`);

  const tracked = new Set([feed, weekly, monthly].flatMap((f) => f?.repos.map((r) => r.fullName) ?? [])).size;
  // Repos that fell off today's list (from the trend history); minimal objects are enough for the mini list.
  const droppedRepos: (Repo & { was: number })[] = dropped.map((d) => {
    const [owner, name] = d.fullName.split("/");
    return {
      owner, name, fullName: d.fullName, url: `https://github.com/${d.fullName}`, description: "", language: null, languageColor: null,
      stars: 0, forks: 0, periodStars: null, builtBy: [], page: pages.has(d.fullName), was: d.rank,
    };
  });
  const gainedToday = feed.repos.reduce((sum, r) => sum + (r.periodStars ?? 0), 0);

  const hero = (
    <section className="hero--home" aria-labelledby="hero-title">
      <span className="eyebrow">
        <i aria-hidden="true" />
        Live GitHub trends · updated automatically
      </span>
      <h1 id="hero-title">
        What GitHub is <em>building</em> right now
      </h1>
      <p>
        The fastest-rising open source repositories in AI, developer tools, web and every major language. Lists rebuild on their own,
        star counts tick live while you watch.
      </p>
      <nav className="pills" aria-label="Browse categories">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/category/${c.slug}/`} className="pill">
            {c.short}
          </Link>
        ))}
      </nav>
      <dl className="statstrip">
        <div>
          <dt>Repos tracked</dt>
          <dd>{fmtFull(tracked)}</dd>
        </div>
        <div>
          <dt>Stars today</dt>
          <dd className="gainv" title={`${fmtFull(gainedToday)} stars gained today by the top ${feed.repos.length}`}>
            +{fmt(gainedToday)}
          </dd>
        </div>
        <div>
          <dt>Last build</dt>
          <dd>
            <time dateTime={feed.fetchedAt}>{utcTime(feed.fetchedAt)}</time>
          </dd>
        </div>
      </dl>
    </section>
  );

  return (
    <TrendingView
      title="Trending on GitHub today"
      intro=""
      hero={hero}
      listTitle="Trending today"
      feed={feed}
      feedKey="trending-daily"
      range="daily"
      base=""
      path="/"
      aside={
        <>
          <MiniList
            title="Hot in AI"
            href="/category/ai/"
            repos={(ai?.repos ?? []).slice(0, 6)}
            label={(r) => (r.periodStars !== null ? `+${fmt(r.periodStars)}` : "")}
          />
          <MiniList
            title="Dropped off"
            repos={droppedRepos}
            numbered={false}
            muted
            label={(r) => `was #${(r as Repo & { was: number }).was}`}
          />
        </>
      }
    />
  );
}
