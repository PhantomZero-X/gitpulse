"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RepoCard, { type Mark } from "./RepoCard";
import { ago } from "@/lib/format";
import { POLL_MS, STARS_MS } from "@/lib/site";
import type { Feed } from "@/lib/types";

type Sort = "rank" | "gain" | "stars" | "momentum";
type Status = "live" | "updating" | "offline" | "paused" | "limited";

/** GitHub search rejects queries over 256 characters, so batch repo: qualifiers. */
function batches(names: string[], max = 240): string[] {
  const out: string[] = [];
  let cur = "";
  for (const n of names) {
    const part = `repo:${n}`;
    if (cur && cur.length + 1 + part.length > max) {
      out.push(cur);
      cur = part;
    } else cur = cur ? `${cur} ${part}` : part;
  }
  if (cur) out.push(cur);
  return out;
}

export default function LiveFeed({
  initial,
  endpoint,
  periodLabel,
  emptyText = "Nothing here right now. Check back in a few minutes.",
  headingLevel = 2,
}: {
  /** Heading level for card titles, so each page keeps a clean h1 > h2 > h3 outline. */
  headingLevel?: 2 | 3;
  initial: Feed;
  /** Static JSON file republished on every build. */
  endpoint: string;
  periodLabel?: string;
  emptyText?: string;
}) {
  const [feed, setFeed] = useState<Feed>(initial);
  const [marks, setMarks] = useState<Record<string, Mark[]>>({});
  const [live, setLive] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<Status>("live");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("rank");
  const [now, setNow] = useState<number | null>(null);
  const [starsAt, setStarsAt] = useState<number | null>(null);
  const prev = useRef<Feed>(initial);
  const liveRef = useRef<Record<string, number>>({});
  const blockedUntil = useRef(0);
  const busy = useRef(false);

  /* -------- live star counts straight from GitHub's API (per visitor) -------- */
  const refreshStars = useCallback(async () => {
    if (document.visibilityState !== "visible" || Date.now() < blockedUntil.current) return;
    const names = prev.current.repos.slice(0, 30).map((r) => r.fullName);
    if (!names.length) return;
    const next: Record<string, number> = { ...liveRef.current };
    const bumps: Record<string, Mark[]> = {};
    let limited = false;
    try {
      for (const query of batches(names)) {
        const res = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=100`, {
          headers: { Accept: "application/vnd.github+json" },
        });
        if (res.status === 403 || res.status === 429) {
          // Out of the anonymous search quota (10/min per IP). Back off until it resets.
          const reset = Number(res.headers.get("x-ratelimit-reset"));
          blockedUntil.current = reset ? reset * 1000 + 1000 : Date.now() + 5 * 60_000;
          limited = true;
          break;
        }
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { items?: { full_name: string; stargazers_count: number }[] };
        for (const it of json.items ?? []) {
          const key = names.find((n) => n.toLowerCase() === it.full_name.toLowerCase()) ?? it.full_name;
          const before = next[key];
          if (before !== undefined && it.stargazers_count > before) bumps[key] = [{ kind: "stars", delta: it.stargazers_count - before }];
          next[key] = it.stargazers_count;
        }
      }
      liveRef.current = next;
      setLive(next);
      if (!limited) setStarsAt(Date.now());
      if (Object.keys(bumps).length) setMarks((m) => ({ ...m, ...bumps }));
      setStatus(limited ? "limited" : "live");
    } catch {
      setStatus("offline");
    }
  }, []);

  /* -------- pick up a new build without reloading -------- */
  const refreshFeed = useCallback(async () => {
    if (busy.current || document.visibilityState !== "visible") return;
    busy.current = true;
    try {
      // Pages caches files for ~10 minutes; the bucket param stops us reading one stale copy forever.
      const res = await fetch(`${endpoint}?t=${Math.floor(Date.now() / POLL_MS)}`);
      if (!res.ok) throw new Error(String(res.status));
      const next = (await res.json()) as Feed;
      if (next.repos.length && next.fetchedAt !== prev.current.fetchedAt) {
        const before = new Map(prev.current.repos.map((r, i) => [r.fullName, { r, i }]));
        const m: Record<string, Mark[]> = {};
        next.repos.forEach((r, i) => {
          const old = before.get(r.fullName);
          if (!old) m[r.fullName] = [{ kind: "new" }];
          else if (old.i !== i) m[r.fullName] = [{ kind: "rank", delta: old.i - i }];
        });
        prev.current = next;
        setFeed(next);
        setMarks(m);
        setTimeout(refreshStars, 1500);
      }
    } catch {
      /* next poll retries */
    } finally {
      busy.current = false;
    }
  }, [endpoint, refreshStars]);

  useEffect(() => {
    setNow(Date.now());
    refreshStars();
    const feedTimer = setInterval(refreshFeed, POLL_MS);
    const starTimer = setInterval(refreshStars, STARS_MS);
    const tick = setInterval(() => setNow(Date.now()), 10_000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        setStatus("live");
        refreshFeed();
        refreshStars();
      } else setStatus("paused");
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(feedTimer);
      clearInterval(starTimer);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refreshFeed, refreshStars]);

  useEffect(() => {
    if (!Object.keys(marks).length) return;
    const t = setTimeout(() => setMarks({}), 9000);
    return () => clearTimeout(t);
  }, [marks]);

  const ranked = useMemo(() => feed.repos.map((r, i) => ({ r, rank: i + 1 })), [feed]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = needle
      ? ranked.filter(({ r }) => `${r.fullName} ${r.description} ${r.language ?? ""}`.toLowerCase().includes(needle))
      : ranked;
    if (sort === "gain") list = [...list].sort((a, b) => (b.r.periodStars ?? 0) - (a.r.periodStars ?? 0));
    if (sort === "momentum") list = [...list].sort((a, b) => (b.r.h?.mo ?? -1) - (a.r.h?.mo ?? -1));
    if (sort === "stars") list = [...list].sort((a, b) => (live[b.r.fullName] ?? b.r.stars) - (live[a.r.fullName] ?? a.r.stars));
    return list;
  }, [ranked, q, sort, live]);

  // Momentum needs a few hours of build snapshots; only offer it once enough repos have it.
  const hasMomentum = useMemo(() => feed.repos.filter((r) => r.h?.mo !== undefined).length >= 3, [feed]);
  useEffect(() => {
    if (sort === "momentum" && !hasMomentum) setSort("rank");
  }, [sort, hasMomentum]);

  const statusText: Record<Status, string> = {
    live: "Live",
    updating: "New data…",
    offline: "Connection lost, retrying",
    paused: "Paused in background",
    limited: "Live stars paused (GitHub limit)",
  };

  return (
    <section className="feed" aria-live="polite">
      <div className="toolbar">
        <div className={`live live--${status}`} role="status">
          <i className="live__dot" />
          <span>{statusText[status]}</span>
          {now !== null && (
            <span className="live__time">
              · list {ago(feed.fetchedAt, now)}
              {starsAt !== null && ` · stars ${ago(new Date(starsAt).toISOString(), now)}`}
            </span>
          )}
        </div>
        <div className="toolbar__controls">
          <label className="search">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input type="search" placeholder="Filter repos…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter repositories" />
          </label>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
            <option value="rank">Trending</option>
            <option value="gain">Top gainers</option>
            <option value="stars">Total stars</option>
            {hasMomentum && <option value="momentum">Momentum (3h)</option>}
          </select>
        </div>
      </div>

      {feed.error && !feed.repos.length && <p className="notice">GitHub didn&apos;t answer during the last update. The next one will retry.</p>}

      {visible.length ? (
        <ol className="cards">
          {visible.map(({ r, rank }) => (
            <li key={r.fullName}>
              <RepoCard repo={r} rank={rank} periodLabel={periodLabel} marks={marks[r.fullName]} live={live[r.fullName]} headingLevel={headingLevel} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty">{q ? `No repos match “${q}”.` : emptyText}</p>
      )}
    </section>
  );
}
