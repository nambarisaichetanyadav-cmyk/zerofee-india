# Project State

- **Active Phase:** Complete (Minimal Dark-First Product Polish Verified)
- **Stage:** verified
- **Next Action:** Refresh http://127.0.0.1:4173/. Push to GitHub to enable daily 05:30 IST automated syncing via `.github/workflows/daily-sync.yml` and deploy `dist/` to Vercel/Netlify/Pages.

## Recent Progress
- 2026-12-31 — Executed complete minimal, startup-grade redesign preserving dark theme and all existing features:
  - Removed `WebGLHeroCanvas`, `SplitTextReveal`, `MagneticButton`, and uninstalled `three`, `@types/three`, and `gsap` (**bundle dropped from ~996 KB → 297 KB / 87 KB gzip, 0 warnings**).
  - Refined dark palette (`#0B0D12` / `#12161F` / `#212736`), typography hierarchy, and `60px` single-row navigation header with light mode toggle preserved.
  - Replaced bloated hero with compact editorial header so real opportunities appear above the fold immediately.
  - Verified across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`375×812`) with **0 console errors** and **0 horizontal overflow**.
  - Fixed two final QA polish items: moved `lg:sticky lg:top-[84px]` directly onto `<aside>` in `FilterSidebar.tsx`, and hid trailing mobile `·` separators in the stats strip.

## Locked Decisions
- Less is more: no continuously moving backgrounds, no floating decorative objects, no unnecessary animation dependencies.
- Strict ₹0 entry-fee gate maintained across live sync (`234` verified free / `30` paid blocked) and `20` official flagship portals.
- Respects `prefers-reduced-motion` and preserves `localStorage` bookmarks/applied/reported/theme.
