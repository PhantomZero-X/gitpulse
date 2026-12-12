import type { Trend } from "./history-core";

export type Range = "daily" | "weekly" | "monthly";

export const RANGES: Range[] = ["daily", "weekly", "monthly"];

export const RANGE_LABEL: Record<Range, string> = {
  daily: "today",
  weekly: "this week",
  monthly: "this month",
};

export const RANGE_TAB: Record<Range, string> = {
  daily: "Today",
  weekly: "This week",
  monthly: "This month",
};

export function parseRange(v: string | null | undefined): Range {
  return v === "weekly" || v === "monthly" ? v : "daily";
}

export interface Contributor {
  login: string;
  avatar: string;
}

export interface Repo {
  owner: string;
  name: string;
  fullName: string;
  url: string;
  description: string;
  language: string | null;
  languageColor: string | null;
  stars: number;
  forks: number;
  /** Stars gained in the trending window (today / this week / this month). */
  periodStars: number | null;
  builtBy: Contributor[];
  topics?: string[];
  createdAt?: string;
  /** Which trending window periodStars refers to, when lists are mixed. */
  period?: Range;
  /** True when this site has a /repo/ page for it. */
  page?: boolean;
  /** Trend history signals (streak, sparkline, rank change...), when GitPulse has history for it. */
  h?: Trend;
}

export interface Feed {
  repos: Repo[];
  fetchedAt: string;
  error?: string;
}

export interface RepoDetail extends Repo {
  homepage: string | null;
  license: string | null;
  openIssues: number;
  watchers: number;
  pushedAt: string;
  createdAt: string;
  archived: boolean;
  ownerAvatar: string;
  topics: string[];
}
