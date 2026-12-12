import Link from "next/link";
import { CATEGORIES, LANGUAGES } from "@/lib/taxonomy";
import { REPO_URL, SITE_NAME } from "@/lib/site";

export function Logo() {
  return (
    <span className="logo__mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path d="M2 12h4l3-8 6 16 3-8h4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function GitHubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="header">
      <div className="header__inner">
        <Link href="/" className="logo" aria-label={`${SITE_NAME} home`}>
          <Logo />
          <span>{SITE_NAME}</span>
        </Link>
        <div className="navwrap">
          <nav className="nav" aria-label="Main">
            <Link href="/">Trending</Link>
            <Link href="/category/ai/">AI</Link>
            <Link href="/category/devtools/">Dev tools</Link>
            <Link href="/category/web/">Web</Link>
            <Link href="/lang/rust/">Rust</Link>
            <Link href="/lang/typescript/">TypeScript</Link>
            <Link href="/trending/weekly/">This week</Link>
          </nav>
          <span className="navwrap__fade" aria-hidden="true" />
        </div>
        <a className="header__gh" href={REPO_URL} target="_blank" rel="noopener" aria-label="GitPulse source on GitHub">
          <GitHubIcon />
          <span>Source</span>
        </a>
      </div>
    </header>
  );
}

export function Sidebar({ activeCategory, activeLang }: { activeCategory?: string; activeLang?: string }) {
  return (
    <aside className="sidebar">
      <section className="panel">
        <h2 className="panel__title">Categories</h2>
        <ul className="chips">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}/`} className={`chip${activeCategory === c.slug ? " chip--on" : ""}`}>
                {c.short}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h2 className="panel__title">Languages</h2>
        <ul className="chips">
          {LANGUAGES.map((l) => (
            <li key={l.slug}>
              <Link href={`/lang/${l.slug}/`} className={`chip${activeLang === l.slug ? " chip--on" : ""}`}>
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel panel--muted">
        <h2 className="panel__title">How live is this?</h2>
        <p>
          The lists rebuild automatically about every 15 to 60 minutes, and open tabs pick up each new build on their own.
          Star counts come straight from GitHub every minute while you&apos;re looking.
        </p>
      </section>
    </aside>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <Link href="/" className="logo">
            <Logo />
            <span>{SITE_NAME}</span>
          </Link>
          <p>
            Real-time GitHub trends, rebuilt automatically from public GitHub data. Not affiliated with GitHub, Inc.
          </p>
        </div>
        <nav aria-label="Categories">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}/`}>
              {c.name}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export function RangeTabs({
  base,
  active,
  ranges = ["daily", "weekly", "monthly"],
}: {
  base: string;
  active: "daily" | "weekly" | "monthly";
  ranges?: ("daily" | "weekly" | "monthly")[];
}) {
  const tabs = [
    { r: "daily", label: "Today", href: base === "" ? "/" : base },
    { r: "weekly", label: "This week", href: base === "" ? "/trending/weekly/" : `${base}/weekly/` },
    { r: "monthly", label: "This month", href: base === "" ? "/trending/monthly/" : `${base}/monthly/` },
  ] as const;
  return (
    <nav className="tabs" aria-label="Time range">
      {tabs.filter((t) => ranges.includes(t.r)).map((t) => (
        <Link key={t.r} href={t.href} className={`tab${active === t.r ? " tab--on" : ""}`} aria-current={active === t.r ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output, with "<" escaped so a description can't close the tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
