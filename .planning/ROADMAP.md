# Roadmap — ZeroFee

- [x] **Phase 1: Project Scaffold & Design Tokens** — Vite + React 19 + TS + Tailwind v4, fonts (Plus Jakarta Sans + DM Sans), semantic light/dark CSS tokens.
- [x] **Phase 2: Daily Data Sync Pipeline & Verified Free Dataset** — `scripts/sync-opportunities.mjs` pulling live public feeds (Unstop, Devfolio, Devpost, Internshala), strict ₹0 entry-fee gate (222 kept, 49 paid blocked), 20 official flagship portals, and `.github/workflows/daily-sync.yml` daily cron (`00:00 UTC / 05:30 IST`).
- [x] **Phase 3: Core Discovery UI** — Header with daily sync pill, search with `/` shortcut, category tabs, sticky desktop filter rail (duplicate bug fixed!) + mobile drawer, Grid/List toggle, slide-over detail drawer, Bookmark/Applied tracker, Flagship Portals tab, Daily Sync Log tab.
- [x] **Phase 4: Verification & Review** — Typecheck & Vite build passing, dataset integrity audit passing (`0` paid, `0` bad URLs, `0` mojibake), browser QA caught & verified fix for duplicate Filters sidebar. (Note: CodeRabbit CLI binary not installed on host yet; manual security/a11y/code review completed.)
