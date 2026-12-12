import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

// Note: crawlers only read robots.txt at a domain's root. On a project page
// (user.github.io/repo) this file is ignored, so submit sitemap.xml in Google
// Search Console instead. With a custom domain it works as-is.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
