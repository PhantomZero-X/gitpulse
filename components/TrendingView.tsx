import Link from "next/link";
import LiveFeed from "./LiveFeed";
import { JsonLd, RangeTabs, Sidebar } from "./Chrome";
import { feedUrl } from "@/lib/feeds";
import { itemListLd } from "@/lib/seo";
import { RANGE_LABEL, type Feed, type Range, type Repo } from "@/lib/types";

export default function TrendingView({
  title,
  intro,
  feed,
  feedKey,
  range,
  base,
  path,
  activeLang,
  activeCategory,
  aside,
  ranges,
  hero,
  listTitle,
}: {
  title: string;
  intro: React.ReactNode;
  feed: Feed;
  feedKey: string;
  range: Range;
  base: string;
  path: string;
  activeLang?: string;
  activeCategory?: string;
  aside?: React.ReactNode;
  ranges?: Range[];
  /** Full-width block above the columns; replaces the default h1 + intro (home hero). */
  hero?: React.ReactNode;
  /** When set, the list gets an h2 section heading and card titles become h3. */
  listTitle?: string;
}) {
  return (
    <>
    {hero}
    <div className="layout">
      <main className="main">
        {!hero && (
          <div className="hero">
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
        )}
        <div className="section-head">
          {listTitle && <h2 className="section-title">{listTitle}</h2>}
          <RangeTabs base={base} active={range} ranges={ranges} />
        </div>
        <LiveFeed initial={feed} endpoint={feedUrl(feedKey)} periodLabel={RANGE_LABEL[range]} headingLevel={listTitle ? 3 : 2} />
        <JsonLd data={itemListLd(title, path, feed.repos)} />
      </main>
      <div className="side">
        {aside}
        <Sidebar activeLang={activeLang} activeCategory={activeCategory} />
      </div>
    </div>
    </>
  );
}

export function RepoLink({ repo, children }: { repo: Repo; children: React.ReactNode }) {
  return repo.page ? (
    <Link href={`/repo/${repo.owner}/${repo.name}/`} prefetch={false}>
      {children}
    </Link>
  ) : (
    <a href={repo.url} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

export function MiniList({
  title,
  repos,
  href,
  label,
  numbered = true,
  muted = false,
}: {
  title: string;
  repos: Repo[];
  href?: string;
  label?: (r: Repo) => string;
  numbered?: boolean;
  /** Muted values (e.g. "was #4") instead of green gains. */
  muted?: boolean;
}) {
  if (!repos.length) return null;
  return (
    <section className={`panel${numbered ? "" : " panel--plain"}${muted ? " panel--mutedvals" : ""}`}>
      <h2 className="panel__title">
        {title}
        {href && (
          <Link href={href} className="panel__more">
            See all
          </Link>
        )}
      </h2>
      <ol className="mini">
        {repos.map((r) => (
          <li key={r.fullName}>
            <RepoLink repo={r}>
              <span className="mini__name">{r.fullName}</span>
              <span className="mini__val">{label ? label(r) : ""}</span>
            </RepoLink>
          </li>
        ))}
      </ol>
    </section>
  );
}
