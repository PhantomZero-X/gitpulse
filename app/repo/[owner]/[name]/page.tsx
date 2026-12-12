import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import RepoCard, { ownerAvatar } from "@/components/RepoCard";
import { GitHubIcon, JsonLd, Sidebar } from "@/components/Chrome";
import { MiniList } from "@/components/TrendingView";
import TrendHistory from "@/components/TrendHistory";
import { getRepo, getTrending, pageSet, withPages } from "@/lib/github";
import { getHistory, withTrends } from "@/lib/history";
import { ago, dateLabel, fmt, fmtFull } from "@/lib/format";
import { breadcrumbLd } from "@/lib/seo";
import { abs, OG_IMAGE } from "@/lib/site";
import { categoriesFor, findLanguage, LANGUAGES } from "@/lib/taxonomy";
import type { Repo, RepoDetail } from "@/lib/types";

export const dynamicParams = false;

// One page per repo on today's and this week's global lists.
export async function generateStaticParams() {
  return [...(await pageSet())].map((full) => {
    const [owner, name] = full.split("/");
    return { owner, name };
  });
}

type Props = { params: Promise<{ owner: string; name: string }> };

const SAFE = /^[A-Za-z0-9_.-]{1,100}$/;

async function load(params: Props["params"]) {
  const { owner, name } = await params;
  if (!SAFE.test(owner) || !SAFE.test(name)) notFound();
  const [detail, daily, weekly] = await Promise.all([
    getRepo(owner, name),
    getTrending("daily").then(withPages).then(withTrends),
    getTrending("weekly").then(withPages).then(withTrends),
  ]);
  const key = `${owner}/${name}`.toLowerCase();
  const inDaily = daily.repos.findIndex((r) => r.fullName.toLowerCase() === key);
  const inWeekly = weekly.repos.findIndex((r) => r.fullName.toLowerCase() === key);
  const fromTrending: Repo | undefined = daily.repos[inDaily] ?? weekly.repos[inWeekly];
  if (!detail && !fromTrending) notFound();
  const repo: Repo = detail ?? fromTrending!;
  return { repo, detail, daily, weekly, inDaily, inWeekly };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { repo } = await load(params);
  const desc = repo.description
    ? `${repo.description} ${fmt(repo.stars)} stars on GitHub.`
    : `${repo.fullName}: ${fmt(repo.stars)} stars on GitHub. See why it's trending.`;
  const path = abs(`/repo/${repo.owner}/${repo.name}`);
  return {
    title: `${repo.fullName}${repo.description ? `: ${repo.description.slice(0, 60)}${repo.description.length > 60 ? "…" : ""}` : ""}`,
    description: desc.slice(0, 300),
    alternates: { canonical: path },
    openGraph: { title: repo.fullName, description: desc.slice(0, 300), url: path, type: "article", images: [OG_IMAGE] },
  };
}

function Stat({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="stat" title={title}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default async function RepoPage({ params }: Props) {
  const { repo, detail, daily, weekly, inDaily, inWeekly } = await load(params);
  const history = await getHistory();
  const histKey = Object.keys(history.repos).find((k) => k.toLowerCase() === repo.fullName.toLowerCase());
  const rec = histKey ? history.repos[histKey] : undefined;
  const d: RepoDetail | null = detail;
  const path = `/repo/${repo.owner}/${repo.name}`;
  const cats = categoriesFor(`${repo.name.replace(/[-_]/g, " ")} ${repo.description} ${(d?.topics ?? []).join(" ")}`);
  const lang = LANGUAGES.find((l) => l.name.toLowerCase() === (repo.language ?? "").toLowerCase());
  const related = (lang ? daily.repos.filter((r) => r.language === repo.language) : daily.repos)
    .filter((r) => r.fullName !== repo.fullName)
    .slice(0, 6);
  const daySpot = inDaily >= 0 ? daily.repos[inDaily] : undefined;
  const weekSpot = inWeekly >= 0 ? weekly.repos[inWeekly] : undefined;

  const ld = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: repo.fullName,
    description: repo.description || undefined,
    codeRepository: repo.url,
    url: abs(path),
    programmingLanguage: repo.language || undefined,
    license: d?.license || undefined,
    dateCreated: d?.createdAt,
    dateModified: d?.pushedAt,
    author: { "@type": "Person", name: repo.owner, url: `https://github.com/${repo.owner}` },
    keywords: d?.topics?.join(", ") || undefined,
  };

  return (
    <div className="layout">
      <main className="main">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Trending</Link> <span aria-hidden="true">/</span>
          {lang && (
            <>
              <Link href={`/lang/${lang.slug}`}>{lang.name}</Link> <span aria-hidden="true">/</span>
            </>
          )}
          <span>{repo.name}</span>
        </nav>

        <header className="repo-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={d?.ownerAvatar ? `${d.ownerAvatar}${d.ownerAvatar.includes("?") ? "&" : "?"}s=128` : ownerAvatar(repo.owner, 128)}
            alt={`${repo.owner} avatar`}
            width={64}
            height={64}
            className="repo-head__avatar"
          />
          <div>
            <h1>
              <span className="card__owner">{repo.owner} / </span>{repo.name}
            </h1>
            {repo.description && <p className="repo-head__desc">{repo.description}</p>}
            <div className="repo-head__actions">
              <a className="btn btn--primary" href={repo.url} target="_blank" rel="noopener">
                <GitHubIcon /> Open on GitHub
              </a>
              {d?.homepage && /^https?:\/\//.test(d.homepage) && (
                <a className="btn" href={d.homepage} target="_blank" rel="noopener nofollow">
                  Website
                </a>
              )}
            </div>
          </div>
        </header>

        {(daySpot || weekSpot) && (
          <section className="spot">
            <h2 className="section-title">Why it&apos;s trending</h2>
            <ul>
              {daySpot && (
                <li>
                  <strong>#{inDaily + 1}</strong> on GitHub trending today
                  {daySpot.periodStars !== null && <> with <strong>+{fmtFull(daySpot.periodStars)}</strong> stars</>}.
                </li>
              )}
              {weekSpot && (
                <li>
                  <strong>#{inWeekly + 1}</strong> this week
                  {weekSpot.periodStars !== null && <> with <strong>+{fmtFull(weekSpot.periodStars)}</strong> stars</>}.
                </li>
              )}
            </ul>
          </section>
        )}

        {rec && <TrendHistory rec={rec} updatedAt={history.updatedAt} />}

        <dl className="stats">
          <Stat label="Stars" value={fmt(repo.stars)} title={fmtFull(repo.stars)} />
          <Stat label="Forks" value={fmt(repo.forks)} title={fmtFull(repo.forks)} />
          {d && <Stat label="Open issues" value={fmt(d.openIssues)} />}
          {d && <Stat label="Watchers" value={fmt(d.watchers)} />}
          {repo.language && <Stat label="Language" value={repo.language} />}
          {d?.license && <Stat label="License" value={d.license} />}
          {d && <Stat label="Created" value={dateLabel(d.createdAt)} />}
          {d && <Stat label="Last push" value={ago(d.pushedAt)} title={d.pushedAt} />}
        </dl>
        {d?.archived && <p className="notice">This repository is archived and read-only.</p>}

        {(cats.length > 0 || (d?.topics?.length ?? 0) > 0) && (
          <section className="topics">
            <h2 className="section-title">Topics</h2>
            <ul className="chips">
              {cats.map((c) => (
                <li key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="chip chip--on">
                    {c.short}
                  </Link>
                </li>
              ))}
              {(d?.topics ?? []).slice(0, 15).map((t) => (
                <li key={t}>
                  <a className="chip" href={`https://github.com/topics/${encodeURIComponent(t)}`} target="_blank" rel="noopener nofollow">
                    {t}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className="fresh">
            <h2 className="section-title">Also trending{lang ? ` in ${lang.name}` : ""}</h2>
            <ol className="cards">
              {related.map((r) => (
                <li key={r.fullName}>
                  <RepoCard repo={r} headingLevel={3} periodLabel="today" />
                </li>
              ))}
            </ol>
          </section>
        )}

        <JsonLd data={ld} />
        <JsonLd
          data={breadcrumbLd([
            { name: "Trending", path: "/" },
            ...(lang ? [{ name: lang.name, path: `/lang/${lang.slug}` }] : []),
            { name: repo.fullName, path },
          ])}
        />
      </main>
      <div className="side">
        <MiniList
          title="Top today"
          href="/"
          repos={daily.repos.slice(0, 6)}
          label={(r) => (r.periodStars !== null ? `+${fmt(r.periodStars)}` : "")}
        />
        <Sidebar activeLang={findLanguage(lang?.slug)?.slug} />
      </div>
    </div>
  );
}
