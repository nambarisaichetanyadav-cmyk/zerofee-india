# SEO Roast Roadmap: zerofee-india.vercel.app (2027-01-01)

Verdict: HackStation had zero `robots.txt`, zero `sitemap.xml`, zero `llms.txt`, no social preview image, and an empty HTML shell for non-JS crawlers.

| # | Tier | Issue | Impact | Fix | Owner | Status |
|---|---|---|---|---|---|---|
| 1 | FATAL | Missing `robots.txt` & `sitemap.xml` | Search & AI crawlers had no explicit allow policy or XML sitemap | Auto-generated `public/robots.txt` (default-allow, blocks `/api/`) and `public/sitemap.xml` via `scripts/generate-seo.mjs` | agent | shipped |
| 2 | FATAL | Empty `<div id="root"></div>` for non-JS crawlers | ChatGPT, Perplexity, Claude & initial fetchers saw zero copy, zero counts, zero table | Build-synced `<noscript>` semantic HTML (`<h1>`, direct lead, category `<table>`, Q&A) generated directly from `public/data/sync-meta.json` | agent | shipped |
| 3 | REVENUE | Generic `<title>` & missing canonical / OG / Twitter image / JSON-LD | Weak CTR for "free hackathons India" & broken link previews on WhatsApp/X/LinkedIn | `<title>Free Hackathons & Internships in India \| HackStation</title>`, canonical URL, full OG/Twitter cards + `public/og-image.jpg`, `WebSite` + `Organization` JSON-LD | agent | shipped |
| 4 | COMPOUNDING | Missing `llms.txt` for AI search / GEO | AI assistants lacked a canonical structured summary of live counts & free-only policy | Auto-generated `public/llms.txt` synced from `public/data/sync-meta.json` (single source of truth) | agent | shipped |
| 5 | REVENUE | Semantic `<table>` missing `<caption>` and `<th scope="col">` | Lower screen-reader & table-extraction clarity on `DepartureBoard` | Added `sr-only` `<caption>` and `scope="col"` on all headers | agent | shipped |
| 6 | COMPOUNDING | Single-URL client SPA (no crawlable `/hackathons`, `/internships`, `/quizzes`, or `/hackathons/[slug]` HTML pages) | Cannot rank individually for long-tail queries like "free AI hackathons India" or individual event names | Add static prerendered landing routes or migrate to SSR/SSG when adding custom domain | founder | next |
| 7 | COMPOUNDING | No custom domain or Google Search Console verification yet | Cannot track real impressions, CTR, or indexation across queries | Connect a custom domain + verify in Google Search Console (and optionally link `https://linkdr.com/mcp`) | founder | next |
| 8 | COMPOUNDING | External editorial backlinks at 0 | Hard to outrank high-authority directories on head terms | Submit to college developer clubs, startup/student directories, and GitHub awesome lists | founder | next |

## Fluff (low priority until rows 6-8 ship)
- Individual `Event` JSON-LD per prerendered hackathon detail route once routes exist.
