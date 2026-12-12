# GitPulse

Real-time GitHub trends: the fastest-rising repositories in AI, developer tools, web, mobile, DevOps, self-hosted, security, data and 16 languages. Static site on GitHub Pages, rebuilt automatically by GitHub Actions. No server, no database, no secrets.

## How "real time" works here

| Layer | Freshness | How |
| --- | --- | --- |
| Trending lists, categories, repo pages | ~15–60 min | Scheduled workflow rebuilds the whole site (`cron: 7,22,37,52 * * * *`). GitHub runs schedules best-effort, so gaps can be longer. |
| Lists in an open tab | picks up each build | Tabs re-fetch `/data/*.json` every 2 min and highlight new repos and rank moves. |
| Star counts | ~1 min | Each visitor's browser asks the GitHub Search API directly (`repo:a repo:b …`, CORS open, 10 req/min per IP anonymous). Gains since the build show as "+N live". |

GitHub's trending list itself changes over hours, so most refreshes show small moves.

## Data sources

- `github.com/trending` HTML (daily / weekly / monthly, per language). There is no official API.
- GitHub Search API for "New this week" per category.
- GitHub REST API for repo details.

The build uses the workflow's own `GITHUB_TOKEN` (higher API limits). Nothing to configure.

## Setup (once)

1. Push this repo to GitHub (default branch `main`).
2. Settings → Pages → Source: **GitHub Actions**.
3. Actions tab → "Build and deploy" → Run workflow (or just push).

The site lands at `https://<user>.github.io/<repo>/`. Base path and canonical URLs come from `actions/configure-pages`, so a custom domain works without code changes.

## Keeping the schedule alive

GitHub disables scheduled workflows in public repos after 60 days without activity. The workflow commits `.github/heartbeat` about once a week to count as activity. If the schedule ever stops, re-enable it from the Actions tab.

## SEO

Every page is pre-rendered HTML with per-page title, description, canonical, Open Graph/Twitter tags, a 1200×630 `og.png`, JSON-LD (`ItemList`, `SoftwareSourceCode`, `BreadcrumbList`) and `sitemap.xml`.

On a project URL (`user.github.io/repo`) crawlers ignore `robots.txt` because it isn't at the domain root. Submit `sitemap.xml` in Google Search Console, or use a custom domain.

## Local development

```sh
npm install
npm run dev                # http://localhost:3000
npx next build             # static export into out/
```

Customize categories and languages in `lib/taxonomy.ts`, refresh timing in `lib/site.ts`, schedule in `.github/workflows/deploy.yml`.

## Stack

Next.js 16 (App Router, `output: "export"`), React 19, TypeScript, plain CSS. Runtime deps: `next`, `react`, `react-dom`.
