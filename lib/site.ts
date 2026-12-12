/** How often open tabs re-check the published data file, in ms. */
export const POLL_MS = 120_000;
/** How often open tabs refresh live star counts from the GitHub API, in ms. */
export const STARS_MS = 60_000;

export const SITE_NAME = "GitPulse";
export const SITE_TAGLINE = "What GitHub is building right now";
export const SITE_DESCRIPTION =
  "Real-time GitHub trends. The fastest-rising repositories in AI, developer tools, web, DevOps, security and every major language, with live star counts.";

/** Source repository, linked from the header. */
export const REPO_URL = "https://github.com/PhantomZero-X/gitpulse";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Public site root including the base path, without a trailing slash. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  return `http://localhost:3000${BASE_PATH}`;
}

/** Absolute URL for a site path like "/category/ai". Always ends with "/" (trailingSlash). */
export function abs(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl()}${p.endsWith("/") ? p : `${p}/`}`;
}

/** Path for static files fetched at runtime (fetch() doesn't add basePath). */
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** Shared social preview image (page-level openGraph replaces the root one, so pages reuse this). */
export const OG_IMAGE = { url: `${siteUrl()}/og.png`, width: 1200, height: 630 };
