import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import LiveFeed from "@/components/LiveFeed";
import RepoCard from "@/components/RepoCard";
import { JsonLd, Sidebar } from "@/components/Chrome";
import { feedUrl, loadFeed } from "@/lib/feeds";
import { newThisWeek, withPages } from "@/lib/github";
import { breadcrumbLd, itemListLd, topNames } from "@/lib/seo";
import { abs, OG_IMAGE } from "@/lib/site";
import { CATEGORIES, findCategory } from "@/lib/taxonomy";

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

async function load(params: Props["params"]) {
  const cat = findCategory((await params).slug);
  if (!cat) notFound();
  const feed = (await loadFeed(`cat-${cat.slug}`))!;
  return { cat, feed };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cat, feed } = await load(params);
  const title = `Trending ${cat.name} repositories on GitHub`;
  return {
    title,
    description: `${cat.blurb}${feed.repos.length ? ` Rising right now: ${topNames(feed.repos)}.` : ""}`,
    alternates: { canonical: abs(`/category/${cat.slug}`) },
    openGraph: { title, url: abs(`/category/${cat.slug}`), images: [OG_IMAGE] },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { cat, feed } = await load(params);
  const fresh = (await withPages({ repos: await newThisWeek(cat) })).repos;
  const path = `/category/${cat.slug}`;

  return (
    <div className="layout">
      <main className="main">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/">Trending</Link> <span aria-hidden="true">/</span> <span>{cat.name}</span>
        </nav>
        <div className="hero">
          <h1>Trending in {cat.name}</h1>
          <p>{cat.blurb}</p>
        </div>

        <h2 className="section-title">Rising right now</h2>
        <LiveFeed
          initial={feed}
          endpoint={feedUrl(`cat-${cat.slug}`)}
          headingLevel={3}
          emptyText={`No ${cat.short} repos on GitHub's trending lists at the moment. The new-this-week list below is still worth a look.`}
        />

        {fresh.length > 0 && (
          <section className="fresh">
            <h2 className="section-title">New this week</h2>
            <p className="section-sub">Created in the last 7 days, most stars first.</p>
            <ol className="cards">
              {fresh.map((r) => (
                <li key={r.fullName}>
                  <RepoCard repo={r} headingLevel={3} />
                </li>
              ))}
            </ol>
          </section>
        )}

        <JsonLd data={itemListLd(`Trending ${cat.name} on GitHub`, path, [...feed.repos, ...fresh])} />
        <JsonLd data={breadcrumbLd([{ name: "Trending", path: "/" }, { name: cat.name, path }])} />
      </main>
      <div className="side">
        <Sidebar activeCategory={cat.slug} />
      </div>
    </div>
  );
}
