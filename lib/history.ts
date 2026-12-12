import { getTrending } from "./github";
import { siteUrl } from "./site";
import {
  droppedOff,
  emptyHistory,
  mergeHistory,
  trendFor,
  validateHistory,
  type Dropped,
  type History,
  type Trend,
} from "./history-core";

export type { Dropped, History, Trend };

/**
 * Where the previously published history lives. Production always uses the live site
 * (NEXT_PUBLIC_SITE_URL is set by actions/configure-pages). GITPULSE_HISTORY_URL exists only for local testing.
 */
function previousUrl(): string | null {
  const override = process.env.GITPULSE_HISTORY_URL;
  if (override) return override;
  if (!process.env.NEXT_PUBLIC_SITE_URL) return null; // local dev without a site: start fresh
  return `${siteUrl()}/data/history.json`;
}

async function fetchPrevious(bust: string, nowMs: number): Promise<History> {
  const base = previousUrl();
  if (!base) {
    console.warn("[history] NEXT_PUBLIC_SITE_URL not set; starting with empty history (local build).");
    return emptyHistory(nowMs);
  }
  const url = `${base}${base.includes("?") ? "&" : "?"}b=${encodeURIComponent(bust)}`;
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      // Static export forbids no-store; the per-build bust param (this build's trending timestamp) gives a unique
      // cache key, so this always reads the live file once per build and shares it across build workers.
      const res = await fetch(url, { cache: "force-cache", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
      if (res.status === 404) {
        console.warn(`[history] ${base} returned 404; first run, starting a new history.`);
        return emptyHistory(nowMs);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        // Not retryable: the file exists but isn't JSON.
        throw Object.assign(new Error(`previous history at ${base} is not valid JSON`), { fatal: true });
      }
      try {
        return validateHistory(json);
      } catch (e) {
        throw Object.assign(e as Error, { fatal: true });
      }
    } catch (e) {
      lastErr = e;
      if ((e as { fatal?: boolean }).fatal) break;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  // Refuse to build rather than publish a wiped history; Pages keeps serving the last good deploy.
  throw new Error(`[history] could not load previous history (${(lastErr as Error)?.message}); failing the build to protect it.`);
}

let memo: Promise<History> | null = null;

/** This build's merged history. Computed once per build worker; deterministic across workers (same inputs + timestamp). */
export function getHistory(): Promise<History> {
  memo ??= (async () => {
    const [d, w, m] = await Promise.all([getTrending("daily"), getTrending("weekly"), getTrending("monthly")]);
    if (!d.repos.length) throw new Error(`[history] daily trending is empty (${d.error ?? "no data"}); refusing to update history.`);
    const nowMs = Date.parse(d.fetchedAt);
    const prev = await fetchPrevious(d.fetchedAt, nowMs);
    const pick = (repos: typeof d.repos) => repos.map((r) => ({ fullName: r.fullName, stars: r.stars, periodStars: r.periodStars }));
    return mergeHistory(prev, { daily: pick(d.repos), weekly: pick(w.repos), monthly: pick(m.repos) }, nowMs);
  })();
  memo.catch(() => {
    memo = null;
  });
  return memo;
}

export async function trendMap(): Promise<(fullName: string) => Trend | undefined> {
  const h = await getHistory();
  const cache = new Map<string, Trend | undefined>();
  return (name) => {
    if (!cache.has(name)) cache.set(name, trendFor(h, name));
    return cache.get(name);
  };
}

export async function getDropped(limit = 6): Promise<Dropped[]> {
  return droppedOff(await getHistory(), limit);
}

/** Attach history signals to every repo in a feed (cheap; shipped in the feed JSON too). */
export async function withTrends<T extends { repos: import("./types").Repo[] }>(feed: T): Promise<T> {
  const get = await trendMap();
  return { ...feed, repos: feed.repos.map((r) => { const h = get(r.fullName); return h ? { ...r, h } : r; }) };
}
