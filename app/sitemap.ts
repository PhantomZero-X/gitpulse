import type { MetadataRoute } from "next";
import { pageSet } from "@/lib/github";
import { LANG_RANGES } from "@/lib/feeds";
import { abs } from "@/lib/site";
import { CATEGORIES, LANGUAGES } from "@/lib/taxonomy";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const repos = [...(await pageSet())];
  return [
    { url: abs("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: abs("/trending/weekly"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: abs("/trending/monthly"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...CATEGORIES.map((c) => ({ url: abs(`/category/${c.slug}`), lastModified: now, changeFrequency: "hourly" as const, priority: 0.9 })),
    ...LANGUAGES.flatMap((l) =>
      LANG_RANGES.map((r) => ({
        url: abs(`/lang/${l.slug}${r === "daily" ? "" : `/${r}`}`),
        lastModified: now,
        changeFrequency: "hourly" as const,
        priority: r === "daily" ? 0.7 : 0.6,
      })),
    ),
    ...repos.map((full) => ({ url: abs(`/repo/${full}`), lastModified: now, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
