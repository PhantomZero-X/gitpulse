import type { Repo } from "./types";
import { abs } from "./site";

export function itemListLd(name: string, path: string, repos: Repo[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: abs(path),
    numberOfItems: repos.length,
    itemListElement: repos.slice(0, 25).map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: r.page ? abs(`/repo/${r.owner}/${r.name}`) : r.url,
      item: {
        "@type": "SoftwareSourceCode",
        name: r.fullName,
        description: r.description || undefined,
        codeRepository: r.url,
        programmingLanguage: r.language || undefined,
      },
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function topNames(repos: Repo[], n = 3): string {
  return repos
    .slice(0, n)
    .map((r) => r.fullName)
    .join(", ");
}
