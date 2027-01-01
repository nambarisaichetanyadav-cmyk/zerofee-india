import { useMemo, useState } from 'react';
import { ArrowRight, Search, Users, Compass, Calendar, Sparkles } from 'lucide-react';
import { isClosingWithinDays } from '../../lib/destinations';
import type { SyncMeta } from '../../types';
import type { Destination, MatchResult, StationView, TravelPass } from '../../types/hackstation';
import { DepartureBoard } from './DepartureBoard';
import { TicketCard } from './TicketCard';

interface StationHomeProps {
  destinations: Destination[];
  syncMeta: SyncMeta | null;
  profiles: TravelPass[];
  matches: MatchResult[];
  savedIds: Set<string>;
  registeredIds: Set<string>;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
  onNavigate: (view: StationView) => void;
  onOpenProfile: (p: TravelPass) => void;
  onOpenAuth: () => void;
  onSelectCategory: (tag: string) => void;
}

const POPULAR_CATEGORIES = [
  { label: 'AI / ML', tag: 'ai' },
  { label: 'Web Dev', tag: 'web' },
  { label: 'Data Science', tag: 'data' },
  { label: 'FinTech', tag: 'fintech' },
  { label: 'Cybersecurity', tag: 'cyber' },
  { label: 'Web3', tag: 'web3' },
  { label: 'Design / UI', tag: 'design' },
  { label: 'DSA / Coding', tag: 'coding' },
];

export function StationHome({
  destinations,
  syncMeta,
  profiles,
  matches,
  savedIds,
  registeredIds,
  onToggleSave,
  onOpenDetail,
  onNavigate,
  onOpenProfile,
  onOpenAuth,
  onSelectCategory,
}: StationHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const hackathons = useMemo(
    () => destinations.filter((d) => d.isHackathon && d.isOpen),
    [destinations]
  );
  const events = useMemo(
    () => destinations.filter((d) => !d.isHackathon && d.isOpen),
    [destinations]
  );
  const internshipsCount = useMemo(
    () => destinations.filter((d) => d.kind === 'internship' && d.isOpen).length,
    [destinations]
  );
  const quizzesAndContestsCount = useMemo(
    () =>
      destinations.filter(
        (d) => !d.isHackathon && d.kind !== 'internship' && d.isOpen
      ).length,
    [destinations]
  );
  const activeSources = useMemo(() => {
    if (syncMeta?.bySource && Object.keys(syncMeta.bySource).length > 0) {
      return Object.entries(syncMeta.bySource).sort((a, b) => b[1] - a[1]);
    }
    const counts = new Map<string, number>();
    for (const d of destinations) {
      if (d.source === 'Community Submission') continue;
      counts.set(d.source, (counts.get(d.source) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [syncMeta, destinations]);
  const liveDepartures = useMemo(
    () => [...hackathons].slice(0, 7),
    [hackathons]
  );
  const featured = useMemo(
    () =>
      [...hackathons]
        .sort((a, b) => b.prizeNumeric - a.prizeNumeric || b.participantsCount - a.participantsCount)
        .slice(0, 3),
    [hackathons]
  );
  const closingSoon = useMemo(
    () => hackathons.filter((d) => isClosingWithinDays(d, 7)).slice(0, 3),
    [hackathons]
  );
  const recentlyAdded = useMemo(
    () =>
      [...destinations]
        .filter((d) => d.isOpen)
        .sort((a, b) => new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime())
        .slice(0, 3),
    [destinations]
  );

  // Universal Search (Hackathons, People, Events)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    return {
      hackathons: hackathons
        .filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.organizer.toLowerCase().includes(q) ||
            d.tags.some((t) => t.toLowerCase().includes(q)) ||
            (d.city || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
      events: events
        .filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.kind.toLowerCase().includes(q) ||
            d.organizer.toLowerCase().includes(q)
        )
        .slice(0, 3),
      people: profiles
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.college.toLowerCase().includes(q) ||
            p.skills.some((s) => s.toLowerCase().includes(q))
        )
        .slice(0, 3),
    };
  }, [searchQuery, hackathons, events, profiles]);

  return (
    <div className="pb-16">
      {/* HERO — Vintage Central Terminal */}
      <section className="border-b-2 border-[#111111] bg-[#F5F0E5]">
        <div className="station-container py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#FFD600] px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#111111]">
                <span>PLATFORM 01</span>
                <span>•</span>
                <span className="tabular-nums">{hackathons.length} HACKATHONS BOARDING</span>
              </div>

              <h1 className="mt-5 font-display text-[40px] font-bold uppercase leading-[0.98] tracking-[-0.03em] text-[#111111] sm:text-[54px] lg:text-[64px]">
                YOUR NEXT BIG IDEA DEPARTS HERE.
              </h1>

              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#333333] sm:text-[17px]">
                Discover hackathons, meet brilliant builders and find the perfect crew for your next journey.
              </p>

              {/* Universal Search */}
              <div className="relative mt-7 max-w-2xl">
                <div className="flex border-2 border-[#111111] bg-white">
                  <div className="relative flex flex-1 items-center">
                    <Search
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#666666]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search hackathons, events, skills, or builders…"
                      aria-label="Universal station search"
                      className="h-12 w-full bg-transparent pl-10 pr-4 text-[14px] text-[#111111] placeholder:text-[#777777] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('hackathons')}
                    className="rail-btn-dark shrink-0 px-6 font-display text-[12px] uppercase tracking-wider cursor-pointer"
                  >
                    Search
                  </button>
                </div>

                {/* Live Universal Results Dropdown */}
                {searchFocused && searchResults && (
                  <div className="absolute inset-x-0 top-full z-30 border-x-2 border-b-2 border-[#111111] bg-white p-3">
                    {searchResults.hackathons.length === 0 &&
                    searchResults.events.length === 0 &&
                    searchResults.people.length === 0 ? (
                      <p className="px-2 py-3 text-[13px] text-[#666666]">
                        No matches at the station for “{searchQuery}”.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {searchResults.hackathons.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777777]">
                              Hackathons
                            </p>
                            {searchResults.hackathons.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onMouseDown={() => onOpenDetail(h)}
                                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#111111]">{h.title}</span>
                                <span className="shrink-0 text-[11px] font-bold text-[#666666]">{h.platform}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.events.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777777]">
                              Events &amp; Departures
                            </p>
                            {searchResults.events.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onMouseDown={() => onOpenDetail(ev)}
                                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#111111]">{ev.title}</span>
                                <span className="shrink-0 text-[11px] uppercase text-[#666666]">{ev.kind}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.people.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777777]">
                              Builders (Travel Passes)
                            </p>
                            {searchResults.people.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onMouseDown={() => onOpenProfile(p)}
                                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#111111]">{p.name}</span>
                                <span className="shrink-0 text-[11px] text-[#666666]">{p.skills.slice(0, 2).join(', ')}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Dual primary CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('hackathons')}
                  className="rail-btn-primary h-12 shrink-0 gap-2 px-6 text-[13px] uppercase tracking-wider cursor-pointer"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Explore Hackathons</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('crew')}
                  className="rail-btn-ghost h-12 shrink-0 gap-2 px-6 text-[13px] uppercase tracking-wider cursor-pointer"
                >
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Find Your Crew</span>
                </button>
              </div>
            </div>

            {/* Right: Vintage Station Pass Summary Card */}
            <div className="lg:col-span-4">
              <div className="border-2 border-[#111111] bg-white">
                <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#111111] px-4 py-3 text-white">
                  <span className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-[#FFD600]">
                    Station Status
                  </span>
                  <div className="barcode-strip-light" aria-hidden="true" />
                </div>
                <div className="grid grid-cols-2 divide-x-2 divide-y-2 divide-[#111111]">
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#777777]">
                      Hackathons
                    </p>
                    <p className="mt-1 font-display text-[30px] font-bold leading-none tabular-nums text-[#111111]">
                      {hackathons.length}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#777777]">
                      Internships
                    </p>
                    <p className="mt-1 font-display text-[30px] font-bold leading-none tabular-nums text-[#111111]">
                      {internshipsCount}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#777777]">
                      Quizzes &amp; Contests
                    </p>
                    <p className="mt-1 font-display text-[30px] font-bold leading-none tabular-nums text-[#111111]">
                      {quizzesAndContestsCount}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#777777]">
                      Closing &lt; 7d
                    </p>
                    <p className="mt-1 font-display text-[30px] font-bold leading-none tabular-nums text-[#D94135]">
                      {hackathons.filter((d) => isClosingWithinDays(d, 7)).length}
                    </p>
                  </div>
                </div>
                <div className="border-t-2 border-[#111111] bg-[#FFD600] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#111111] tabular-nums">
                  {destinations.length} Free Live · {activeSources.length} Trusted Sources · Auto-Synced Daily
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE DEPARTURES BOARD */}
      <section className="station-container mt-12">
        <DepartureBoard
          destinations={liveDepartures}
          subtitle={`AUTO-SYNCED DAILY FROM ${activeSources.length} TRUSTED SOURCES${syncMeta ? ` · ${syncMeta.totalPaidFilteredOut} PAID BLOCKED` : ''}`}
          onSelect={onOpenDetail}
          onViewAll={() => onNavigate('hackathons')}
        />

        {/* Daily AI Sync & Verified Sources Strip */}
        <div className="mt-4 border-2 border-[#111111] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5decb] pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#1c7c4a] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-white">
                DAILY AI SYNC ACTIVE
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                {syncMeta?.aiMode === 'gemini'
                  ? 'Gemini 2.0 Flash Audit'
                  : syncMeta?.aiMode === 'openai'
                    ? 'OpenAI gpt-4o-mini Audit'
                    : 'Zero-Fee & Expiry Auto-Prune'}
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#666666] tabular-nums">
              {syncMeta?.scheduleLabel || 'Daily at 05:30 IST (00:00 UTC) + auto-prune on visit'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeSources.map(([src, count]) => (
              <span
                key={src}
                className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F5F0E5] px-2.5 py-1 text-[11px] font-bold text-[#111111]"
              >
                <span>{src === 'Unstop' ? 'Unstop (Dare2Compete)' : src}</span>
                <span className="bg-[#FFD600] px-1 text-[10px] tabular-nums">{count}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="station-container mt-12">
        <div className="mb-4 flex items-end justify-between border-b-2 border-[#111111] pb-2">
          <h2 className="font-display text-[22px] font-bold uppercase tracking-tight text-[#111111]">
            Popular Routes &amp; Categories
          </h2>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#777777]">
            SELECT TRACK
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {POPULAR_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => onSelectCategory(cat.tag)}
              className="group flex flex-col justify-between border-2 border-[#111111] bg-white p-3 text-left transition-colors hover:bg-[#FFD600] cursor-pointer"
            >
              <span className="font-display text-[10px] font-bold text-[#777777] group-hover:text-[#111111] tabular-nums">
                TRK 0{idx + 1}
              </span>
              <span className="mt-2 font-display text-[14px] font-bold text-[#111111]">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED DESTINATIONS */}
      <section className="station-container mt-14">
        <div className="mb-5 flex items-end justify-between border-b-2 border-[#111111] pb-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777]">
              Express Destinations
            </p>
            <h2 className="font-display text-[24px] font-bold uppercase tracking-tight text-[#111111]">
              Featured Hackathons
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hackathons')}
            className="font-display text-[12px] font-bold uppercase tracking-wider text-[#111111] underline cursor-pointer"
          >
            View all →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((d) => (
            <TicketCard
              key={d.id}
              destination={d}
              saved={savedIds.has(d.id)}
              registered={registeredIds.has(d.id)}
              onToggleSave={onToggleSave}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </section>

      {/* CLOSING SOON */}
      {closingSoon.length > 0 && (
        <section className="station-container mt-14">
          <div className="mb-5 flex items-end justify-between border-b-2 border-[#D94135] pb-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D94135]">
                Final Boarding Call
              </p>
              <h2 className="font-display text-[24px] font-bold uppercase tracking-tight text-[#111111]">
                Closing Soon
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {closingSoon.map((d) => (
              <TicketCard
                key={d.id}
                destination={d}
                saved={savedIds.has(d.id)}
                registered={registeredIds.has(d.id)}
                onToggleSave={onToggleSave}
                onOpenDetail={onOpenDetail}
              />
            ))}
          </div>
        </section>
      )}

      {/* UPCOMING TECH EVENTS */}
      <section className="station-container mt-14">
        <div className="mb-5 flex items-end justify-between border-b-2 border-[#111111] pb-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777]">
              Quizzes, Contests &amp; Internships
            </p>
            <h2 className="font-display text-[24px] font-bold uppercase tracking-tight text-[#111111]">
              Upcoming Tech Events
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="inline-flex items-center gap-1 font-display text-[12px] font-bold uppercase tracking-wider text-[#111111] underline cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All events →</span>
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.slice(0, 3).map((d) => (
            <TicketCard
              key={d.id}
              destination={d}
              saved={savedIds.has(d.id)}
              registered={registeredIds.has(d.id)}
              onToggleSave={onToggleSave}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </section>

      {/* RECOMMENDED TEAMMATES (HONEST — real registered builders only!) */}
      <section className="station-container mt-14">
        <div className="mb-5 flex items-end justify-between border-b-2 border-[#111111] pb-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#777777]">
              Complementary-Skill Matching
            </p>
            <h2 className="font-display text-[24px] font-bold uppercase tracking-tight text-[#111111]">
              Recommended Teammates
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('crew')}
            className="font-display text-[12px] font-bold uppercase tracking-wider text-[#111111] underline cursor-pointer"
          >
            Find Your Crew →
          </button>
        </div>

        {matches.length === 0 ? (
          <div className="border-2 border-[#111111] bg-white p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 font-display text-[16px] font-bold uppercase text-[#111111]">
                  <Sparkles className="h-4 w-4 text-[#111111]" aria-hidden="true" />
                  Zero fake profiles on this station
                </p>
                <p className="mt-1 max-w-xl text-[13px] text-[#555555]">
                  Every Travel Pass on HackStation belongs to a real builder. Issue your Travel Pass to unlock complementary-skill matching and start boarding crews.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="rail-btn-primary shrink-0 px-5 py-2.5 text-[12px] uppercase tracking-wider cursor-pointer"
              >
                Issue Travel Pass
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {matches.slice(0, 3).map((m) => (
              <div key={m.pass.id} className="border-2 border-[#111111] bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[16px] font-bold text-[#111111]">{m.pass.name}</p>
                    <p className="text-[12px] text-[#666666]">{m.pass.college || m.pass.location}</p>
                  </div>
                  <span className="bg-[#FFD600] px-2 py-0.5 font-display text-[12px] font-bold text-[#111111] tabular-nums">
                    {m.score}%
                  </span>
                </div>
                <p className="mt-2 text-[12px] text-[#444444]">{m.reasons.join(' • ')}</p>
                <button
                  type="button"
                  onClick={() => onOpenProfile(m.pass)}
                  className="rail-btn-ghost mt-3 w-full py-1.5 text-[12px] uppercase cursor-pointer"
                >
                  View Travel Pass
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY ADDED */}
      <section className="station-container mt-14">
        <div className="mb-5 flex items-end justify-between border-b-2 border-[#111111] pb-2">
          <h2 className="font-display text-[24px] font-bold uppercase tracking-tight text-[#111111]">
            Recently Added
          </h2>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#777777]">
            NEW ARRIVALS
          </span>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recentlyAdded.map((d) => (
            <TicketCard
              key={d.id}
              destination={d}
              saved={savedIds.has(d.id)}
              registered={registeredIds.has(d.id)}
              onToggleSave={onToggleSave}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
