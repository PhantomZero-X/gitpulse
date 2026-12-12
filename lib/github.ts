import { categoriesFor, type Category } from "./taxonomy";
import type { Contributor, Feed, Range, Repo, RepoDetail } from "./types";

const UA = "Mozilla/5.0 (compatible; GitPulse/1.0; +https://vercel.com)";

/* ------------------------------------------------------------------ */
/* github.com/trending scraper (no official API exists)               */
/* ------------------------------------------------------------------ */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const stripTags = (s: string) => decode(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const toInt = (s: string | undefined) => (s ? parseInt(s.replace(/[^\d]/g, ""), 10) || 0 : 0);

export function parseTrending(html: string): Repo[] {
  const chunks = html.split('<article class="Box-row').slice(1);
  const repos: Repo[] = [];
  for (const raw of chunks) {
    const end = raw.indexOf("</article>");
    const a = (end === -1 ? raw : raw.slice(0, end)).replace(/<svg[\s\S]*?<\/svg>/g, "");
    const href = a.match(/<h2[^>]*>\s*<a[^>]*?href="\/([^"/]+)\/([^"/]+)"/);
    if (!href) continue;
    const [, owner, name] = href;
    const desc = a.match(/<p class="col-9[^"]*">([\s\S]*?)<\/p>/);
    const lang = a.match(/itemprop="programmingLanguage">([^<]+)</);
    const color = a.match(/repo-language-color"\s+style="background-color:\s*([^";]+)/);
    const stars = a.match(/\/stargazers"[^>]*>\s*([\d,]+)\s*<\/a>/);
    const forks = a.match(/\/forks"[^>]*>\s*([\d,]+)\s*<\/a>/);
    const period = a.match(/([\d,]+)\s+stars?\s+(?:today|this week|this month)/);
    const builtBy: Contributor[] = [];
    for (const m of a.matchAll(/<img class="avatar[^"]*" src="([^"]+)"[^>]*alt="@([^"]+)"/g)) {
      builtBy.push({ avatar: decode(m[1]), login: decode(m[2]) });
    }
    repos.push({
      owner: decode(owner),
      name: decode(name),
      fullName: `${decode(owner)}/${decode(name)}`,
      url: `https://github.com/${owner}/${name}`,
      description: desc ? stripTags(desc[1]) : "",
      language: lang ? decode(lang[1].trim()) : null,
      languageColor: color ? color[1].trim() : null,
      stars: toInt(stars?.[1]),
      forks: toInt(forks?.[1]),
      periodStars: period ? toInt(period[1]) : null,
      builtBy,
    });
  }
  return repos;
}

/**
 * Trending repos for a window and optional language (GitHub path segment, e.g. "rust", "c++").
 * Fetched once per build (force-cache dedupes it across every page that needs it).
 */
export async function getTrending(range: Range = "daily", ghLang?: string): Promise<Feed> {
  const path = ghLang ? `/${encodeURIComponent(ghLang)}` : "";
  const url = `https://github.com/trending${path}?since=${range}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`GitHub trending answered ${res.status}`);
    const repos = parseTrending(await res.text());
    if (!repos.length) throw new Error("GitHub trending page had no repositories (layout change?)");
    const date = res.headers.get("date");
    return { repos, fetchedAt: (date ? new Date(date) : new Date()).toISOString() };
  } catch (e) {
    return { repos: [], fetchedAt: new Date().toISOString(), error: (e as Error).message };
  }
}

/* ------------------------------------------------------------------ */
/* GitHub REST API (token optional, strongly recommended)             */
/* ------------------------------------------------------------------ */

function apiHeaders(): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "GitPulse" };
  const token = process.env.GITHUB_TOKEN;
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

interface ApiRepo {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  subscribers_count?: number;
  watchers_count: number;
  topics?: string[];
  homepage: string | null;
  license: { spdx_id?: string; name?: string } | null;
  pushed_at: string;
  created_at: string;
  archived: boolean;
  owner: { login: string; avatar_url: string };
}

function fromApi(r: ApiRepo): Repo {
  return {
    owner: r.owner.login,
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    description: r.description ?? "",
    language: r.language,
    languageColor: null,
    stars: r.stargazers_count,
    forks: r.forks_count,
    periodStars: null,
    builtBy: [{ login: r.owner.login, avatar: `${r.owner.avatar_url}${r.owner.avatar_url.includes("?") ? "&" : "?"}s=40` }],
    topics: r.topics ?? [],
    createdAt: r.created_at,
  };
}

export async function searchRepos(q: string, perPage = 10): Promise<Repo[]> {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=${perPage}`;
  try {
    const res = await fetch(url, { headers: apiHeaders(), cache: "force-cache" });
    if (!res.ok) return [];
    const json = (await res.json()) as { items?: ApiRepo[] };
    return (json.items ?? []).map(fromApi);
  } catch {
    return [];
  }
}

/** Brand-new repos (created in the last 7 days) in a category, most-starred first. */
export async function newThisWeek(cat: Category, limit = 12): Promise<Repo[]> {
  const since = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const lists = await Promise.all(cat.topics.map((t) => searchRepos(`topic:${t} created:>${since}`, limit)));
  return dedupe(lists.flat())
    .sort((a, b) => b.stars - a.stars)
    .slice(0, limit);
}

export async function getRepo(owner: string, name: string): Promise<RepoDetail | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`, {
      headers: apiHeaders(),
      cache: "force-cache",
    });
    if (!res.ok) return null;
    const r = (await res.json()) as ApiRepo;
    return {
      ...fromApi(r),
      homepage: r.homepage || null,
      license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : r.license?.name ?? null,
      openIssues: r.open_issues_count,
      watchers: r.subscribers_count ?? r.watchers_count,
      pushedAt: r.pushed_at,
      createdAt: r.created_at,
      archived: r.archived,
      ownerAvatar: r.owner.avatar_url,
      topics: r.topics ?? [],
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

export function dedupe(repos: Repo[]): Repo[] {
  const seen = new Set<string>();
  return repos.filter((r) => {
    const k = r.fullName.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Trending repos (today + this week) that match a category, ranked by stars gained. */
export async function trendingInCategory(cat: Category): Promise<Feed> {
  const [d, w] = await Promise.all([getTrending("daily"), getTrending("weekly")]);
  const today = new Set(d.repos.map((r) => r.fullName));
  const repos = dedupe([
    ...d.repos.map((r) => ({ ...r, period: "daily" as const })),
    ...w.repos.map((r) => ({ ...r, period: "weekly" as const })),
  ])
    .filter((r) => categoriesFor(`${r.name.replace(/[-_]/g, " ")} ${r.description}`).some((c) => c.slug === cat.slug))
    // today's movers first, then the week's
    .sort((a, b) => Number(today.has(b.fullName)) - Number(today.has(a.fullName)));
  return { repos, fetchedAt: d.fetchedAt, error: d.error && w.error ? d.error : undefined };
}

/* ------------------------------------------------------------------ */
/* static-site helpers                                                 */
/* ------------------------------------------------------------------ */

/** Repos that get their own /repo/ page: everything on today's and this week's global lists. */
export async function pageSet(): Promise<Set<string>> {
  const [d, w] = await Promise.all([getTrending("daily"), getTrending("weekly")]);
  return new Set([...d.repos, ...w.repos].map((r) => r.fullName));
}

/** Flag repos that have an internal page; the rest link straight to GitHub. */
export async function withPages<T extends { repos: Repo[] }>(feed: T): Promise<T> {
  const set = await pageSet();
  return { ...feed, repos: feed.repos.map((r) => ({ ...r, page: set.has(r.fullName) })) };
}
