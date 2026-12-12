import Link from "next/link";
import { fmt, fmtFull } from "@/lib/format";
import { RANGE_LABEL, type Repo } from "@/lib/types";
import Sparkline, { FlameIcon, sparkLabel } from "./Sparkline";

export type Mark = { kind: "new" } | { kind: "stars"; delta: number } | { kind: "rank"; delta: number };

function StarIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor">
      <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
    </svg>
  );
}

function ForkIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor">
      <path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1.5 11.5 6 7l3 3 5.5-5.5M10 4.5h4.5V9" />
    </svg>
  );
}

/** Owner avatar from GitHub's public avatar redirect (works for users and orgs). */
export const ownerAvatar = (owner: string, size = 80) => `https://github.com/${encodeURIComponent(owner)}.png?size=${size}`;

export default function RepoCard({
  repo,
  rank,
  periodLabel,
  marks = [],
  headingLevel = 2,
  live,
}: {
  repo: Repo;
  rank?: number;
  periodLabel?: string;
  marks?: Mark[];
  headingLevel?: 2 | 3;
  /** Current star count fetched live in the browser, if newer than the build. */
  live?: number;
}) {
  const stars = live !== undefined && live > repo.stars ? live : repo.stars;
  const liveGain = stars - repo.stars;
  const H = headingLevel === 2 ? "h2" : "h3";
  const h = repo.h;
  const isNew = marks.some((m) => m.kind === "new");
  const firstTime = !isNew && h?.nw === true;
  const starBump = marks.find((m): m is Extract<Mark, { kind: "stars" }> => m.kind === "stars");
  const liveMove = marks.find((m): m is Extract<Mark, { kind: "rank" }> => m.kind === "rank");
  // A rank change seen live in this tab wins; otherwise show the change recorded in the trend history.
  const rankMove = liveMove ?? (h?.rd ? { kind: "rank" as const, delta: h.rd } : undefined);
  const rankWhy = liveMove ? "since the last update" : h?.rdv === "day" ? "since yesterday" : "since the previous build";
  const period = repo.period ? RANGE_LABEL[repo.period] : (periodLabel ?? "");
  const cls = ["card", rank === undefined && "card--norank", rank !== undefined && rank <= 3 && "card--top", isNew && "card--new", starBump && "card--bump"]
    .filter(Boolean)
    .join(" ");

  const label = (
    <>
      <span className="card__owner">{repo.owner} / </span>
      <span className="card__name">{repo.name}</span>
    </>
  );

  return (
    <article className={cls}>
      {rank !== undefined && (
        <div className="card__rank" aria-label={`Rank ${rank}`}>
          <span>{rank}</span>
          {rankMove && (
            <small className={rankMove.delta > 0 ? "up" : "down"} title={`${rankMove.delta > 0 ? "Up" : "Down"} ${Math.abs(rankMove.delta)} ${rankWhy}`}>
              {rankMove.delta > 0 ? "↑" : "↓"}
              {Math.abs(rankMove.delta)}
            </small>
          )}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="card__avatar" src={ownerAvatar(repo.owner)} alt={`${repo.owner} avatar`} width={40} height={40} loading="lazy" decoding="async" />
      <div className="card__body">
        <div className="card__head">
          <H className="card__title">
            {repo.page ? (
              <Link href={`/repo/${repo.owner}/${repo.name}/`} prefetch={false}>
                {label}
              </Link>
            ) : (
              <a href={repo.url} target="_blank" rel="noopener">
                {label}
              </a>
            )}
            {isNew && <span className="badge badge--new">New</span>}
            {firstTime && (
              <span className="badge badge--new" title="First time on GitHub's daily trending list">
                New
              </span>
            )}
          </H>
          {(repo.periodStars !== null || h?.sp) && (
            <span className="card__pulse">
              {h?.sp && <Sparkline points={h.sp} label={sparkLabel(h.sp, h.spw)} />}
              {repo.periodStars !== null && (
                <span className="gain" title={`${fmtFull(repo.periodStars)} stars gained ${period}`}>
                  <TrendIcon />+{fmtFull(repo.periodStars)} {period}
                  {starBump && <em className="bump">+{starBump.delta}</em>}
                </span>
              )}
            </span>
          )}
        </div>
        {repo.description && <p className="card__desc">{repo.description}</p>}
        <div className="card__meta">
          {repo.language && (
            <span className="meta">
              <i className="dot" style={{ background: repo.languageColor ?? "var(--muted)" }} />
              {repo.language}
            </span>
          )}
          <span className="meta" title={`${fmtFull(stars)} stars`}>
            <StarIcon /> {fmt(stars)}
            {liveGain > 0 && (
              <em className="livegain" title={`+${fmtFull(liveGain)} stars since this list was built`}>
                +{fmtFull(liveGain)} live
              </em>
            )}
          </span>
          <span className="meta" title={`${fmtFull(repo.forks)} forks`}>
            <ForkIcon /> {fmt(repo.forks)}
          </span>
          {h && h.st >= 2 && (
            <span className="streak" title={`On GitHub's daily trending list ${h.st} days in a row`}>
              <FlameIcon />
              {h.st}-day streak
            </span>
          )}
          {repo.builtBy.length > 0 && (
            <span className="avatars" aria-label="Built by">
              {repo.builtBy.slice(0, 5).map((c) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={c.login} src={c.avatar} alt={`@${c.login}`} title={`@${c.login}`} width={20} height={20} loading="lazy" decoding="async" />
              ))}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
