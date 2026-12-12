import Link from "next/link";
import { CATEGORIES, LANGUAGES } from "@/lib/taxonomy";
import { SITE_NAME } from "@/lib/site";

export function Header() {
  return (
    <header className="header">
      <div className="header__inner">
        <Link href="/" className="logo" aria-label={`${SITE_NAME} home`}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M2 12h4l3-8 6 16 3-8h4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{SITE_NAME}</span>
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/">Trending</Link>
          <Link href="/category/ai">AI</Link>
          <Link href="/category/devtools">Dev tools</Link>
          <Link href="/lang/rust">Rust</Link>
          <Link href="/lang/typescript">TypeScript</Link>
        </nav>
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
              <Link href={`/category/${c.slug}`} className={`chip${activeCategory === c.slug ? " chip--on" : ""}`}>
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
              <Link href={`/lang/${l.slug}`} className={`chip${activeLang === l.slug ? " chip--on" : ""}`}>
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
      <p>
        {SITE_NAME} tracks public data from GitHub. Not affiliated with GitHub, Inc.
      </p>
      <nav aria-label="Footer">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/category/${c.slug}`}>
            {c.name}
          </Link>
        ))}
      </nav>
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
