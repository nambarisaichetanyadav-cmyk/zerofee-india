# ZeroFee — Free Student Opportunities Hub (India)

## Vision
A single, fast, daily-updated web hub where Indian students discover verified **₹0 entry fee** internships, hackathons, quizzes, competitions, and fellowships—both online and offline—with direct official registration links and zero clutter or paid traps.

## Target User & Core Demo Flow
1. Student opens **ZeroFee** and immediately searches or filters by category (`Hackathons`, `Internships`, `Quizzes`, `Competitions`), mode (`Online`, `Offline`, `Hybrid`), Indian city/state, source, or closing-soon deadline.
2. Student sees clear **₹0 Verified Free** badges, real deadlines, prizes/stipends, and opens any opportunity's detail drawer to inspect eligibility, save/bookmark it, or click straight through to the official Unstop / Devfolio / Devpost / Internshala / Org registration URL.
3. Student checks the **Flagship Portals** tab for permanent annual/rolling big-org portals (SIH, AICTE, ISRO, DRDO, NITI Aayog, TCS CodeVita, Flipkart GRiD, GSoC, MyGov Quiz, Tata Crucible, etc.) and the **Daily Sync Log** tab to inspect daily automated ingestion, paid-entry rejection counts, and the daily cron pipeline.

## Tech Stack & Constraints
- Frontend: Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons
- Styling: Custom CSS token palette (`--paper`, `--surface`, `--ink`, `--cobalt`, `--emerald`, `--amber-warm`), Plus Jakarta Sans + DM Sans, light/dark toggle, WCAG AA 4.5:1 contrast, mobile-first responsive layout
- Data & Daily Sync: Node.js ESM pipeline (`scripts/sync-opportunities.mjs`) pulling public feeds from Unstop, Devfolio, Devpost, and Internshala (where accessible without bypassing anti-bot gates), enforcing strict `entryFee === 0` filtering, merging with curated official flagship portals (`src/data/flagship-portals.json`), writing `public/data/opportunities.json` and `public/data/sync-meta.json`
- Automation: GitHub Actions daily cron (`.github/workflows/daily-sync.yml` at `00:00 UTC` / `05:30 IST` daily)
- Persistence: `localStorage` for saved/bookmarked opportunities, applied tracker, theme preference, and reported-link flags

## Out of Scope (MVP Cut Line)
- User authentication / backend database (pure static-first app with automated daily JSON rebuilds — zero server hosting cost, easy to deploy on Vercel or GitHub Pages)
- Bypassing CAPTCHAs, login walls, or anti-bot protections on third-party sites
- Submitting applications directly on students' behalf (always routes to the official registration URL)
