# Project State

- **Active Phase:** HackStation v1 Production Build & Deploy
- **Stage:** verified
- **Production URL:** https://zerofee-india.vercel.app
- **Latest Commit:** `1419136` (deployed `READY` on Vercel `dpl_5rjQ5nb1pJnNwEXyuLHyddb4zVae`)
- **Supabase Status:** Schema ready at `supabase/schema.sql`; cloud project creation hit free-tier 2-project limit on org `bzhosjqyhcnrukdwaioc`. Dual-mode persistence active via `src/lib/hackstationStore.ts` + conditional `src/lib/supabase.ts` client.
- **Next Action:** Verify live HackStation deployment on Vercel with Obscura; once user frees a Supabase free project slot (or supplies `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`), apply `supabase/schema.sql` and wire env vars on Vercel.

## Recent Progress
- 2027-01-01 — Strengthened ZeroFee free-only & completed-deadline auto-deletion rules (without touching visual design): batched AI audit now flags both hidden fees (`paidIds`) and expired/closed deadlines (`expiredIds`); stronger `PAID_FEE_REGEX` + `CLOSED_TEXT_REGEX` caught 6 extra hidden-fee listings (`83` paid blocked, `754` verified ₹0 free live); `App.tsx` now auto-prunes expired/non-free items on visit and every 5 minutes; `SubmitEventModal` locks entry fee to `₹0` with a mandatory confirmation checkbox.
- 2027-01-01 — Expanded HackStation daily AI sync engine (`lib/sync-engine.mjs`) from 8 to 11 trusted sources (added `AtCoder`, `Remotive`, `Arbeitnow`, deepened parallel pagination across `Unstop (Dare2Compete)`, `Devfolio`, `Devpost`, `Internshala`), pushed live inventory to **759 verified ₹0 listings** (**292 hackathons**, **288 internships**, **93 quizzes**, **83 competitions**, **3 fellowships**; `77` paid blocked). Added live Daily AI Sync status strip & source breakdown chips on `StationHome`, plus paginated category counts in `EventsView`.
- 2027-01-01 — Replaced ZeroFee UI with **HackStation**, a vintage railway-themed Hackathon Discovery & Team Collaboration Platform (`#111111`, `#FFD600`, `#F5F0E5`, `#FFFFFF`, `#777777`, `#D94135`, `Space Grotesk` + `Inter`):
  - Full global navigation (`Station`, `Hackathons`, `Events`, `Find Your Crew`, `Community`, `My Tickets`, `Inbox`, `Notifications`, `Profile`, `Submit Event`).
  - `StationHome`: hero `"YOUR NEXT BIG IDEA DEPARTS HERE."`, universal search, status board, departure board table, popular routes, featured/closing soon/upcoming events, honest recommended teammates empty state, recently added.
  - `HackathonsView` & `EventsView`: full filters (mode, location, status, deadline, tech, beginner, prize, format, fee), 5 sorts, pagination, event type strip.
  - `DestinationDetailModal`: overview, schedule, rules & eligibility, FAQs, Google Calendar, `.ics`, WhatsApp share, bookmark, mark registered, jump to Find Crew.
  - `CrewView`, `CommunityView`, `InboxView`, `ProfileViews`, `MyTicketsView`, `Modals`: complementary-skill matching algorithm (`src/lib/matching.ts`), crew creation/join/invite/accept/decline/withdraw/leave/remove, connection requests, permission-gated DMs, crew discussions, event submissions, notifications.
  - Kept real 8-source sync engine (`lib/sync-engine.mjs`, `/api/opportunities`, `/api/sync`) intact; zero fake events or fake participant profiles seeded.
  - Verified live on Vercel with **Obscura** (`StationHome`, `HackathonsView`, `CrewView`, `0` console errors, `128` live hackathons + `171` tech events + `26` closing < 7d, `0` fake builders). Fixed ticket logo framing, title wrapping, and hero CTA alignment in `1419136`.
