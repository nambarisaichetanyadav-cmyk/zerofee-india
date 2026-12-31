# Project State

- **Active Phase:** Deployed & Live on Vercel Production
- **Stage:** verified
- **Production URL:** https://zerofee-india.vercel.app
- **GitHub Repo:** https://github.com/nambarisaichetanyadav-cmyk/zerofee-india
- **Next Action:** Optional — add `GEMINI_API_KEY` (or `OPENAI_API_KEY`) in Vercel Project Environment Variables to upgrade the backend audit layer from deterministic rules to live LLM fee auditing.

## Recent Progress
- 2026-12-31 — Expanded live ingestion from 4 to **8 trusted free platforms**: Unstop, Devfolio, Devpost, Internshala, **HackerEarth**, **CodeChef**, **Codeforces**, and **LeetCode** (**283 active verified ₹0 listings**, **28 paid blocked**, **3 expired auto-pruned** locally; live `/api/opportunities` confirmed `200 OK` on Vercel with `283` listings).
- 2026-12-31 — Expanded official flagship portals from 20 to **24** (added MLH, Codeforces, CodeChef, LeetCode).
- 2026-12-31 — Built shared engine (`lib/sync-engine.mjs`), Vercel Serverless API (`api/opportunities.js`, `api/sync.js`), Vercel daily cron (`vercel.json` -> `0 0 * * *`), and client-side real-time expiry pruning on every visit.
- 2026-12-31 — Polished **Light Mode** (`#f8f9fb`, crisp card shadows, calibrated contrast) and verified sticky `Filters` rail (`y=84px` while scrolling) with **0 console errors**.
- 2026-12-31 — Created GitHub repo and deployed directly to Vercel production (`dpl_BRqy4KPtpxATkqN66h4UFijGoW9J`, state `READY`).
