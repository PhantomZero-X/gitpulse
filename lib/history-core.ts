/**
 * Trend history: pure merge + derive logic (no Next.js / network imports, so it can be unit-tested with plain Node).
 *
 * The site has no database. Every build downloads the previously published /data/history.json from the live site,
 * merges in what it just scraped, and publishes the result again. Compact keys keep the file small.
 */

export const HISTORY_VERSION = 1;
/** Daily points kept per repo (UTC days, including today). */
export const KEEP_DAYS = 30;
/** Intraday snapshots kept per repo. */
export const KEEP_SNAP_SECONDS = 48 * 3600;
/** Builds closer together than this replace the last snapshot instead of adding one. */
export const SNAP_MIN_GAP = 10 * 60;

/** One UTC day for one repo. */
export interface DayPoint {
  /** UTC date, YYYY-MM-DD */
  t: string;
  /** Best rank on today's global daily list that day (1-based). */
  b?: number;
  /** Last seen rank on the daily list that day. */
  r?: number;
  /** Total stars (last seen that day). */
  s: number;
  /** Stars gained "today" as reported by GitHub trending (last seen). */
  g?: number;
  /** Lists it appeared on that day: any of "d" (daily), "w" (weekly), "m" (monthly). */
  l: string;
}

/** Intraday snapshot: [unix seconds, daily rank (0 = not on the daily list), total stars]. */
export type Snap = [number, number, number];

export interface RepoHistory {
  /** First date GitPulse saw it on any tracked list. */
  f: string;
  /** First date it appeared on the daily list (absent = never). */
  fd?: string;
  /** Last date it was seen on any tracked list. */
  ls: string;
  /** Peak (best) daily rank and the date of it. */
  pk?: number;
  pkd?: string;
  d: DayPoint[];
  i: Snap[];
}

export interface History {
  version: number;
  /** Date (UTC) the history started; "New" badges only make sense after this day. */
  since: string;
  /** ISO time of the build that produced this file. */
  updatedAt: string;
  /** Daily list (full names, in rank order) at updatedAt. */
  daily: string[];
  repos: Record<string, RepoHistory>;
}

export interface ListEntry {
  fullName: string;
  stars: number;
  periodStars: number | null;
}

export interface BuildLists {
  daily: ListEntry[];
  weekly: ListEntry[];
  monthly: ListEntry[];
}

export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day: string, n: number) => dayKey(Date.parse(`${day}T00:00:00Z`) + n * 864e5);

export function emptyHistory(nowMs: number): History {
  return { version: HISTORY_VERSION, since: dayKey(nowMs), updatedAt: new Date(nowMs).toISOString(), daily: [], repos: {} };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Throws on anything that isn't a valid v1 history, so a corrupt file can never be merged and republished. */
export function validateHistory(v: unknown): History {
  if (!isObj(v)) throw new Error("history.json is not an object");
  if (v.version !== HISTORY_VERSION) throw new Error(`history.json has schema version ${String(v.version)}, expected ${HISTORY_VERSION}`);
  if (typeof v.since !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.since)) throw new Error("history.json: bad 'since'");
  if (typeof v.updatedAt !== "string" || Number.isNaN(Date.parse(v.updatedAt))) throw new Error("history.json: bad 'updatedAt'");
  if (!Array.isArray(v.daily) || !isObj(v.repos)) throw new Error("history.json: missing 'daily' or 'repos'");
  for (const [k, r] of Object.entries(v.repos)) {
    if (!isObj(r) || typeof r.f !== "string" || typeof r.ls !== "string" || !Array.isArray(r.d) || !Array.isArray(r.i)) {
      throw new Error(`history.json: bad entry for ${k}`);
    }
  }
  return v as unknown as History;
}

/** Merge one build's lists into the previous history. Returns a new object; `prev` is not modified. */
export function mergeHistory(prev: History, lists: BuildLists, nowMs: number): History {
  const day = dayKey(nowMs);
  const now = Math.floor(nowMs / 1000);
  const repos: Record<string, RepoHistory> = structuredClone(prev.repos);

  const daily = new Map(lists.daily.map((r, i) => [r.fullName, { ...r, rank: i + 1 }]));
  const weekly = new Map(lists.weekly.map((r) => [r.fullName, r]));
  const monthly = new Map(lists.monthly.map((r) => [r.fullName, r]));

  const point = (rec: RepoHistory, stars: number) => {
    let p = rec.d.find((x) => x.t === day);
    if (!p) {
      p = { t: day, s: stars, l: "" };
      rec.d.push(p);
      rec.d.sort((a, b) => (a.t < b.t ? -1 : 1));
    }
    p.s = stars;
    return p;
  };
  const flag = (p: DayPoint, c: string) => {
    if (!p.l.includes(c)) p.l = ["d", "w", "m"].filter((x) => x === c || p.l.includes(x)).join("");
  };

  for (const name of new Set([...daily.keys(), ...weekly.keys()])) {
    const d = daily.get(name);
    const w = weekly.get(name);
    const stars = d?.stars ?? w!.stars;
    const rec: RepoHistory = repos[name] ?? { f: day, ls: day, d: [], i: [] };
    repos[name] = rec;
    rec.ls = day;
    const p = point(rec, stars);
    if (d) {
      flag(p, "d");
      p.b = p.b === undefined ? d.rank : Math.min(p.b, d.rank);
      p.r = d.rank;
      if (d.periodStars !== null) p.g = d.periodStars;
      if (!rec.fd) rec.fd = day;
      if (rec.pk === undefined || d.rank < rec.pk) {
        rec.pk = d.rank;
        rec.pkd = day;
      }
    }
    if (w) flag(p, "w");
    if (monthly.has(name)) flag(p, "m");

    const snap: Snap = [now, d?.rank ?? 0, stars];
    const last = rec.i[rec.i.length - 1];
    if (last && Math.abs(now - last[0]) < SNAP_MIN_GAP) rec.i[rec.i.length - 1] = snap;
    else if (!last || now > last[0]) rec.i.push(snap);
  }
  // Monthly-only appearances just mark repos we already track (keeps the file small).
  for (const name of monthly.keys()) {
    const rec = repos[name];
    if (rec && !daily.has(name) && !weekly.has(name) && rec.ls === day) flag(point(rec, monthly.get(name)!.stars), "m");
  }

  // Pruning.
  const oldestDay = addDays(day, -(KEEP_DAYS - 1));
  const oldestSnap = now - KEEP_SNAP_SECONDS;
  for (const [name, rec] of Object.entries(repos)) {
    if (rec.ls < oldestDay) {
      delete repos[name];
      continue;
    }
    rec.d = rec.d.filter((p) => p.t >= oldestDay);
    rec.i = rec.i.filter((s) => s[0] >= oldestSnap);
  }

  return {
    version: HISTORY_VERSION,
    since: prev.since && prev.since < day ? prev.since : day,
    updatedAt: new Date(nowMs).toISOString(),
    daily: lists.daily.map((r) => r.fullName),
    repos,
  };
}

/* ------------------------------------------------------------------ */
/* derived signals                                                     */
/* ------------------------------------------------------------------ */

/** Compact per-repo signals shipped inside every feed JSON (so live list swaps keep their badges). */
export interface Trend {
  /** Current streak: consecutive UTC days on the daily list, ending today. */
  st: number;
  /** Days on the daily list in the last 30. */
  dt: number;
  /** Peak daily rank + date. */
  pk?: number;
  pkd?: string;
  /** First seen on any tracked list. */
  fs: string;
  /** First ever appearance on the daily list is today. */
  nw?: true;
  /** Daily-rank change (positive = moved up) and what it is compared with. */
  rd?: number;
  rdv?: "day" | "build";
  /** Star sparkline points (oldest first) and the window they cover. */
  sp?: number[];
  spw?: "48h" | "30d";
  /** Momentum: stars per hour over the last ~3 hours of snapshots. */
  mo?: number;
}

function downsample(xs: number[], max: number): number[] {
  if (xs.length <= max) return xs;
  const out: number[] = [];
  for (let k = 0; k < max; k++) out.push(xs[Math.round((k * (xs.length - 1)) / (max - 1))]);
  return out;
}

export function streakOf(rec: RepoHistory, day: string): number {
  const onDaily = new Set(rec.d.filter((p) => p.b !== undefined).map((p) => p.t));
  let n = 0;
  for (let t = day; onDaily.has(t); t = addDays(t, -1)) n++;
  return n;
}

export function trendFor(h: History, fullName: string): Trend | undefined {
  const rec = h.repos[fullName];
  if (!rec) return undefined;
  const nowMs = Date.parse(h.updatedAt);
  const day = dayKey(nowMs);
  const now = Math.floor(nowMs / 1000);
  const t: Trend = { st: streakOf(rec, day), dt: rec.d.filter((p) => p.b !== undefined).length, fs: rec.f };
  if (rec.pk !== undefined) {
    t.pk = rec.pk;
    t.pkd = rec.pkd;
  }
  if (rec.fd === day && h.since < day) t.nw = true;

  // Rank change: versus yesterday's last daily rank, else versus the previous build's snapshot.
  const today = rec.d.find((p) => p.t === day);
  if (today?.r !== undefined) {
    const yesterday = rec.d.find((p) => p.t === addDays(day, -1));
    if (yesterday?.r !== undefined) {
      if (yesterday.r !== today.r) {
        t.rd = yesterday.r - today.r;
        t.rdv = "day";
      }
    } else {
      const prevSnap = [...rec.i].reverse().find((s) => s[0] < now - 60 && s[1] > 0);
      if (prevSnap && prevSnap[1] !== today.r) {
        t.rd = prevSnap[1] - today.r;
        t.rdv = "build";
      }
    }
  }

  // Sparkline: intraday when there's enough of it, else daily totals.
  const snaps = rec.i;
  if (snaps.length >= 3 && snaps[snaps.length - 1][0] - snaps[0][0] >= 3600) {
    t.sp = downsample(snaps.map((s) => s[2]), 24);
    t.spw = "48h";
  } else if (rec.d.length >= 2) {
    t.sp = rec.d.map((p) => p.s);
    t.spw = "30d";
  }
  if (t.sp && t.sp.every((v) => v === t.sp![0])) {
    delete t.sp;
    delete t.spw;
  }

  // Momentum over the last ~3h (needs at least 45 minutes of data).
  const last = snaps[snaps.length - 1];
  if (last && last[0] >= now - 600) {
    const base = snaps.find((s) => s[0] >= now - 3 * 3600);
    if (base && last[0] - base[0] >= 45 * 60) t.mo = Math.round(((last[2] - base[2]) / ((last[0] - base[0]) / 3600)) * 10) / 10;
  }
  return t;
}

export interface Dropped {
  fullName: string;
  /** Last daily rank it held. */
  rank: number;
  /** UTC day it was last on the daily list. */
  day: string;
}

/** Repos that were on the daily list today or yesterday but aren't on it now. */
export function droppedOff(h: History, limit = 6): Dropped[] {
  const day = dayKey(Date.parse(h.updatedAt));
  const yesterday = addDays(day, -1);
  const current = new Set(h.daily);
  const out: Dropped[] = [];
  for (const [name, rec] of Object.entries(h.repos)) {
    if (current.has(name)) continue;
    const p = [...rec.d].reverse().find((x) => x.r !== undefined && (x.t === day || x.t === yesterday));
    if (p) out.push({ fullName: name, rank: p.r!, day: p.t });
  }
  return out.sort((a, b) => (a.day !== b.day ? (a.day < b.day ? 1 : -1) : a.rank - b.rank)).slice(0, limit);
}
