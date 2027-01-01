import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Globe,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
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

type DiscoverTab = 'trending' | 'closing' | 'new' | 'online' | 'offline' | 'prizes';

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

function shortClose(iso: string | null): { date: string; sub: string; urgent: boolean } {
  if (!iso) return { date: 'OPEN', sub: 'Open now', urgent: false };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: 'OPEN', sub: 'Open', urgent: false };
  const date = d
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
    .toUpperCase();
  const days = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (days <= 0) return { date, sub: 'today', urgent: true };
  if (days === 1) return { date, sub: 'tomorrow', urgent: true };
  return { date, sub: `in ${days} days`, urgent: days <= 7 };
}

function compactPrize(prize: string | null): string {
  if (!prize) return 'See page';
  const cleaned = prize.replace(/\s*(pool|prizes?)\s*$/i, '').trim();
  const inr = cleaned.match(/₹\s*([\d,]+)/);
  if (inr) {
    const n = Number(inr[1].replace(/,/g, ''));
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
    if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return `₹${n}`;
  }
  const usd = cleaned.match(/\$\s*([\d,]+)/);
  if (usd) {
    const n = Number(usd[1].replace(/,/g, ''));
    if (n >= 1000) return `$${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return `$${n}`;
  }
  return cleaned.length > 14 ? `${cleaned.slice(0, 12)}…` : cleaned;
}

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
  const [discoverTab, setDiscoverTab] = useState<DiscoverTab>('trending');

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
  const closingWeekCount = useMemo(
    () => hackathons.filter((d) => isClosingWithinDays(d, 7)).length,
    [hackathons]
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

  // Featured platform 1: top prize / popularity split layout
  const featuredList = useMemo(
    () =>
      [...hackathons]
        .sort((a, b) => b.prizeNumeric - a.prizeNumeric || b.participantsCount - a.participantsCount)
        .slice(0, 4),
    [hackathons]
  );
  const heroFeatured = featuredList[0] || null;
  const sideFeatured = featuredList.slice(1, 4);

  // Discover platform 2: segmented tab view
  const discoverItems = useMemo(() => {
    if (discoverTab === 'closing') {
      return [...hackathons]
        .sort((a, b) => {
          const da = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
          const db = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
          return da - db;
        })
        .slice(0, 6);
    }
    if (discoverTab === 'new') {
      return [...hackathons]
        .sort((a, b) => new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime())
        .slice(0, 6);
    }
    if (discoverTab === 'online') {
      return hackathons.filter((d) => d.mode === 'online').slice(0, 6);
    }
    if (discoverTab === 'offline') {
      return hackathons.filter((d) => d.mode !== 'online').slice(0, 6);
    }
    if (discoverTab === 'prizes') {
      return [...hackathons]
        .filter((d) => d.prizeNumeric > 0)
        .sort((a, b) => b.prizeNumeric - a.prizeNumeric)
        .slice(0, 6);
    }
    return [...hackathons]
      .sort((a, b) => b.participantsCount - a.participantsCount)
      .slice(0, 6);
  }, [hackathons, discoverTab]);

  const liveDepartures = useMemo(() => hackathons.slice(0, 7), [hackathons]);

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
      {/* Subtle Illustrated Railway Station Skyline Ribbon */}
      <div className="w-full overflow-hidden bg-[#181818]" aria-hidden="true">
        <svg
          viewBox="0 0 1440 78"
          className="block h-[54px] w-full sm:h-[70px]"
          preserveAspectRatio="xMidYMax slice"
        >
          <rect width="1440" height="78" fill="#181818" />
          {/* Distant skyline blocks */}
          <rect x="40" y="34" width="60" height="44" fill="#232323" />
          <rect x="120" y="22" width="48" height="56" fill="#212121" />
          <rect x="200" y="38" width="84" height="40" fill="#242424" />
          <rect x="330" y="26" width="56" height="52" fill="#222222" />
          <rect x="420" y="36" width="90" height="42" fill="#252525" />
          <rect x="930" y="34" width="88" height="44" fill="#242424" />
          <rect x="1060" y="24" width="52" height="54" fill="#222222" />
          <rect x="1150" y="38" width="76" height="40" fill="#252525" />
          <rect x="1270" y="20" width="54" height="58" fill="#212121" />
          <rect x="1350" y="34" width="64" height="44" fill="#232323" />
          {/* Glowing warm windows */}
          <g fill="#FFD400" opacity="0.65">
            <rect x="52" y="42" width="5" height="6" />
            <rect x="66" y="42" width="5" height="6" />
            <rect x="132" y="32" width="5" height="6" />
            <rect x="148" y="46" width="5" height="6" />
            <rect x="220" y="48" width="5" height="6" />
            <rect x="252" y="48" width="5" height="6" />
            <rect x="346" y="38" width="5" height="6" />
            <rect x="444" y="46" width="5" height="6" />
            <rect x="954" y="46" width="5" height="6" />
            <rect x="1076" y="34" width="5" height="6" />
            <rect x="1174" y="48" width="5" height="6" />
            <rect x="1286" y="32" width="5" height="6" />
            <rect x="1370" y="44" width="5" height="6" />
          </g>
          {/* Central arched train terminal dome */}
          <path d="M580 78 L580 54 A140 42 0 0 1 860 54 L860 78 Z" fill="#2b261b" stroke="#FFD400" strokeWidth="1.5" opacity="0.9" />
          <path d="M625 78 A95 30 0 0 1 815 78" fill="#FFD400" opacity="0.18" />
          <rect x="615" y="48" width="210" height="30" fill="#1f1c14" />
          <g stroke="#FFD400" strokeWidth="1" opacity="0.55">
            <line x1="650" y1="48" x2="650" y2="78" />
            <line x1="685" y1="48" x2="685" y2="78" />
            <line x1="720" y1="48" x2="720" y2="78" />
            <line x1="755" y1="48" x2="755" y2="78" />
            <line x1="790" y1="48" x2="790" y2="78" />
          </g>
          {/* Ground rail */}
          <line x1="0" y1="76" x2="1440" y2="76" stroke="#FFD400" strokeWidth="2" strokeDasharray="10 6" />
        </svg>
      </div>

      {/* COMPACT EDITORIAL HERO */}
      <section className="border-b border-[#e4dccb] bg-[#F5F0E5]">
        <div className="station-container py-9 sm:py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#dfd5c0] bg-white px-3 py-1 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#181818]">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                <span>{destinations.length} Free (₹0) Live Opportunities</span>
              </div>

              <h1 className="mt-4 font-display text-[44px] font-extrabold uppercase leading-[0.94] tracking-tight text-[#181818] sm:text-[58px] lg:text-[66px]">
                YOUR NEXT BIG IDEA DEPARTS HERE.
              </h1>

              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#5e594f] sm:text-[16px]">
                Discover free hackathons, internships, quizzes, and coding contests across trusted platforms — and find the right crew for your next journey.
              </p>

              {/* Clean Rounded Search Bar */}
              <div className="relative mt-6 max-w-2xl">
                <div className="flex items-center rounded-xl border border-[#d6ccb7] bg-white px-2 shadow-sm focus-within:border-[#181818]">
                  <Search
                    className="ml-2 h-4 w-4 shrink-0 text-[#8e887c]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, technology, organizer, or city…"
                    aria-label="Universal station search"
                    className="h-12 w-full bg-transparent px-3 text-[14px] text-[#181818] placeholder:text-[#8e887c] focus:outline-none"
                  />
                  <kbd className="mr-2 hidden rounded border border-[#e4dccb] bg-[#faf7f0] px-1.5 py-0.5 font-mono-num text-[11px] text-[#7c766a] sm:inline-block">
                    /
                  </kbd>
                  <button
                    type="button"
                    onClick={() => onNavigate('hackathons')}
                    className="rail-btn-dark h-9 shrink-0 px-4 text-[13px] uppercase tracking-wider cursor-pointer"
                  >
                    Search
                  </button>
                </div>

                {searchFocused && searchResults && (
                  <div className="absolute inset-x-0 top-full z-30 mt-1.5 rounded-xl border border-[#d6ccb7] bg-white p-3 shadow-xl">
                    {searchResults.hackathons.length === 0 &&
                    searchResults.events.length === 0 &&
                    searchResults.people.length === 0 ? (
                      <p className="px-2 py-3 text-[13px] text-[#6f6a60]">
                        No matches at the station for “{searchQuery}”.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {searchResults.hackathons.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                              Hackathons
                            </p>
                            {searchResults.hackathons.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onMouseDown={() => onOpenDetail(h)}
                                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#181818]">{h.title}</span>
                                <span className="shrink-0 font-mono-num text-[11px] text-[#6f6a60]">{h.platform}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.events.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                              Internships, Quizzes &amp; Contests
                            </p>
                            {searchResults.events.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onMouseDown={() => onOpenDetail(ev)}
                                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#181818]">{ev.title}</span>
                                <span className="shrink-0 text-[11px] uppercase text-[#6f6a60]">{ev.kind}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.people.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                              Builders
                            </p>
                            {searchResults.people.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onMouseDown={() => onOpenProfile(p)}
                                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#F5F0E5] cursor-pointer"
                              >
                                <span className="truncate font-semibold text-[#181818]">{p.name}</span>
                                <span className="shrink-0 text-[11px] text-[#6f6a60]">{p.skills.slice(0, 2).join(', ')}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('hackathons')}
                  className="rail-btn-primary h-11 gap-2 px-5 text-[13px] uppercase tracking-wider cursor-pointer"
                >
                  <span>Explore Hackathons</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('crew')}
                  className="rail-btn-ghost h-11 gap-2 px-5 text-[13px] uppercase tracking-wider cursor-pointer"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Find Your Crew</span>
                </button>
              </div>
            </div>

            {/* Clean Ticket-Stub Station Status */}
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-xl border border-[#e4dccb] bg-white shadow-sm">
                <div className="flex items-center justify-between bg-[#181818] px-4 py-3 text-white">
                  <span className="font-display text-[15px] font-bold uppercase tracking-widest text-[#FFD400]">
                    Station Status
                  </span>
                  <div className="barcode-strip-light" aria-hidden="true" />
                </div>
                <div className="grid grid-cols-2 divide-x divide-y divide-[#ece5d7]">
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Hackathons
                    </p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-[#181818]">
                      {hackathons.length}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Internships
                    </p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-[#181818]">
                      {internshipsCount}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Quizzes &amp; Contests
                    </p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-[#181818]">
                      {quizzesAndContestsCount}
                    </p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Closing &lt; 7d
                    </p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-[#C93B2B]">
                      {closingWeekCount}
                    </p>
                  </div>
                </div>
                <div className="border-t border-[#e4dccb] bg-[#FFD400] px-4 py-2 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#181818]">
                  {activeSources.length} live sources · ₹0 free enforced daily
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM 1 — FEATURED OPPORTUNITIES (Split Hero + Mini Tickets) */}
      {heroFeatured && (
        <section className="station-container mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="platform-badge">1</span>
                <div className="leading-none">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                    Platform
                  </p>
                  <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#181818]">
                    Featured
                  </p>
                </div>
              </div>
              <h2 className="mt-2 font-display text-[34px] font-extrabold uppercase leading-none tracking-tight text-[#181818] sm:text-[42px]">
                Featured Opportunities
              </h2>
              <p className="mt-1 text-[13px] text-[#6f6a60]">
                Biggest prize pools and most popular free hackathons still open for registration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('hackathons')}
              className="font-display text-[14px] font-bold uppercase tracking-wider text-[#181818] hover:underline cursor-pointer"
            >
              See all by prize →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Large Featured Ticket */}
            <article
              onClick={() => onOpenDetail(heroFeatured)}
              className="ticket-card flex cursor-pointer flex-col overflow-hidden lg:col-span-7"
            >
              <div className="grid flex-1 grid-cols-1 sm:grid-cols-12">
                <div className="relative flex min-h-[190px] items-center justify-center bg-[#181818] p-6 sm:col-span-6">
                  <div className="w-full rounded-md border-2 border-[#FFD400] bg-[#181818] px-4 py-3 text-center">
                    <p className="font-display text-[22px] font-extrabold uppercase leading-tight text-[#FFD400]">
                      {heroFeatured.title}
                    </p>
                  </div>
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#181818]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                    Open
                  </span>
                </div>
                <div className="flex flex-col p-5 sm:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#7c766a]">
                      {heroFeatured.kind} · {heroFeatured.mode}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(heroFeatured.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d8d2c5] bg-white hover:border-[#181818] cursor-pointer"
                      aria-label="Save featured hackathon"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${savedIds.has(heroFeatured.id) ? 'fill-[#FFD400] stroke-[#181818]' : 'text-[#555]'}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <p className="mt-1 text-[12px] font-medium text-[#6f6a60]">
                    {heroFeatured.organizer}
                  </p>
                  <h3 className="mt-2 font-display text-[28px] font-extrabold uppercase leading-[0.98] text-[#181818]">
                    {heroFeatured.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-[13px] text-[#5e594f]">
                    {heroFeatured.description}
                  </p>
                  <div className="mt-auto flex flex-col gap-1 pt-4 text-[12px] text-[#5e594f]">
                    <span className="inline-flex items-center gap-1.5">
                      {heroFeatured.mode === 'online' ? (
                        <Globe className="h-3.5 w-3.5 text-[#8e887c]" aria-hidden="true" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-[#8e887c]" aria-hidden="true" />
                      )}
                      {heroFeatured.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#8e887c]" aria-hidden="true" />
                      {heroFeatured.teamSizeLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ticket-stub-divider flex items-center justify-between gap-4 bg-[#fdfbf7] px-5 py-3.5">
                <div className="flex items-start gap-7">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Prize Pool
                    </p>
                    <p className="mt-0.5 font-ui text-[18px] font-bold text-[#181818] tabular-nums">
                      {compactPrize(heroFeatured.prizeLabel)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                      Closes
                    </p>
                    <p className="mt-0.5 font-display text-[22px] font-bold leading-none text-[#181818] tabular-nums">
                      {shortClose(heroFeatured.deadlineIso).date}
                    </p>
                    <p className="text-[11px] font-medium text-[#7c766a]">
                      {shortClose(heroFeatured.deadlineIso).sub}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="ticket-barcode-tall hidden sm:block" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold uppercase tracking-wider text-[#181818]">
                    Details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </article>

            {/* Right: 3 Compact Horizontal Mini-Tickets + CTA */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              {sideFeatured.map((item) => {
                const dl = shortClose(item.deadlineIso);
                return (
                  <article
                    key={item.id}
                    onClick={() => onOpenDetail(item)}
                    className="ticket-card flex cursor-pointer items-stretch overflow-hidden"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3 p-3.5">
                      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-md bg-[#181818] px-2 text-center">
                        <span className="line-clamp-2 font-display text-[11px] font-bold uppercase leading-tight text-[#FFD400]">
                          {item.title}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-[#7c766a]">{item.organizer}</p>
                        <h3 className="truncate font-ui text-[14px] font-bold text-[#181818]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 truncate text-[11px] text-[#6f6a60]">
                          {item.mode === 'online' ? 'Online' : item.city || item.location} · {compactPrize(item.prizeLabel)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(item.id);
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e4dccb] bg-white hover:border-[#181818] cursor-pointer"
                        aria-label={`Save ${item.title}`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${savedIds.has(item.id) ? 'fill-[#FFD400] stroke-[#181818]' : 'text-[#666]'}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    <div className="ticket-stub-vdivider flex w-[84px] shrink-0 flex-col items-center justify-center bg-[#fdfbf7] px-2 text-center">
                      <p className="text-[8px] font-bold uppercase tracking-widest text-[#8e887c]">
                        Closes
                      </p>
                      <p className="mt-0.5 font-display text-[18px] font-bold leading-none text-[#181818] tabular-nums">
                        {dl.date}
                      </p>
                      <p className={`mt-0.5 text-[10px] font-medium ${dl.urgent ? 'text-[#C93B2B]' : 'text-[#7c766a]'}`}>
                        {dl.sub}
                      </p>
                    </div>
                  </article>
                );
              })}
              <button
                type="button"
                onClick={() => onNavigate('hackathons')}
                className="rail-btn-ghost mt-auto h-11 w-full text-[13px] uppercase tracking-wider cursor-pointer"
              >
                Explore All Hackathons
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PLATFORM 2 — DISCOVER HACKATHONS (Segmented Pill Tabs) */}
      <section className="station-container mt-14">
        <div className="mb-5">
          <div className="flex items-center gap-2.5">
            <span className="platform-badge">2</span>
            <div className="leading-none">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                Platform
              </p>
              <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#181818]">
                Departures
              </p>
            </div>
          </div>
          <h2 className="mt-2 font-display text-[34px] font-extrabold uppercase leading-none tracking-tight text-[#181818] sm:text-[42px]">
            Discover Hackathons
          </h2>
          <p className="mt-1 text-[13px] text-[#6f6a60]">
            Open ₹0 free events, sorted the way you need. Save any ticket to track it later.
          </p>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['trending', 'Trending', hackathons.length],
                ['closing', 'Closing Soon', closingWeekCount],
                ['new', 'Newly Added', hackathons.length],
                ['online', 'Online', hackathons.filter((d) => d.mode === 'online').length],
                ['offline', 'In Person', hackathons.filter((d) => d.mode !== 'online').length],
                ['prizes', 'Top Prizes', hackathons.filter((d) => d.prizeNumeric > 0).length],
              ] as [DiscoverTab, string, number][]
            ).map(([id, label, count]) => {
              const active = discoverTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDiscoverTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-[13px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    active
                      ? 'border-[#181818] bg-[#181818] text-white'
                      : 'border-[#dcd2bf] bg-white text-[#3d3a34] hover:border-[#181818]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] ${
                      active ? 'bg-[#FFD400] text-[#181818]' : 'bg-[#f1ece1] text-[#6f6a60]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hackathons')}
            className="font-display text-[14px] font-bold uppercase tracking-wider text-[#181818] hover:underline cursor-pointer"
          >
            View all {hackathons.length} →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {discoverItems.map((d) => (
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

      {/* POPULAR TRACKS */}
      <section className="station-container mt-14">
        <div className="mb-4 flex items-end justify-between border-b border-[#dfd5c0] pb-2">
          <h2 className="font-display text-[26px] font-extrabold uppercase tracking-tight text-[#181818]">
            Popular Routes &amp; Tracks
          </h2>
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-widest text-[#8e887c]">
            Filter by theme
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {POPULAR_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => onSelectCategory(cat.tag)}
              className="group flex flex-col justify-between rounded-xl border border-[#e4dccb] bg-white p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#181818] hover:bg-[#FFD400] cursor-pointer"
            >
              <span className="font-mono-num text-[10px] font-semibold text-[#8e887c] group-hover:text-[#181818]">
                TRK 0{idx + 1}
              </span>
              <span className="mt-2 font-ui text-[14px] font-bold text-[#181818]">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* PLATFORM 3 — LIVE DEPARTURES BOARD + DAILY AI SYNC BAR */}
      <section className="station-container mt-14">
        <DepartureBoard
          destinations={liveDepartures}
          subtitle={`AUTO-SYNCED DAILY FROM ${activeSources.length} TRUSTED SOURCES${syncMeta ? ` · ${syncMeta.totalPaidFilteredOut} PAID BLOCKED` : ''}`}
          onSelect={onOpenDetail}
          onViewAll={() => onNavigate('hackathons')}
        />

        <div className="mt-3 rounded-xl border border-[#e4dccb] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efe9dc] pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#15803D] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-white">
                Daily AI Sync Active
              </span>
              <span className="text-[12px] font-semibold text-[#181818]">
                {syncMeta?.aiMode === 'gemini'
                  ? 'Gemini 2.0 Flash Fee & Expiry Audit'
                  : syncMeta?.aiMode === 'openai'
                    ? 'OpenAI gpt-4o-mini Fee & Expiry Audit'
                    : 'Zero-Fee & Completed-Deadline Auto-Deletion'}
              </span>
            </div>
            <span className="font-mono-num text-[11px] text-[#7c766a]">
              {syncMeta?.scheduleLabel || 'Daily at 05:30 IST (00:00 UTC) + auto-prune on visit'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeSources.map(([src, count]) => (
              <span
                key={src}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e4dccb] bg-[#faf7f0] px-2.5 py-1 text-[11px] font-semibold text-[#181818]"
              >
                <span>{src === 'Unstop' ? 'Unstop (Dare2Compete)' : src}</span>
                <span className="rounded-full bg-[#FFD400] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#181818]">
                  {count}
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM 4 — INTERNSHIPS, QUIZZES & CONTESTS */}
      <section className="station-container mt-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="platform-badge">3</span>
              <div className="leading-none">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                  Platform
                </p>
                <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#181818]">
                  More Tracks
                </p>
              </div>
            </div>
            <h2 className="mt-2 font-display text-[32px] font-extrabold uppercase leading-none tracking-tight text-[#181818] sm:text-[38px]">
              Internships, Quizzes &amp; Contests
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="font-display text-[14px] font-bold uppercase tracking-wider text-[#181818] hover:underline cursor-pointer"
          >
            View all {events.length} →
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

      {/* RECOMMENDED TEAMMATES */}
      <section className="station-container mt-14">
        <div className="mb-4 flex items-end justify-between border-b border-[#dfd5c0] pb-2">
          <h2 className="font-display text-[26px] font-extrabold uppercase tracking-tight text-[#181818]">
            Recommended Teammates
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('crew')}
            className="font-display text-[14px] font-bold uppercase tracking-wider text-[#181818] hover:underline cursor-pointer"
          >
            Team Finder →
          </button>
        </div>
        {matches.length === 0 ? (
          <div className="rounded-xl border border-[#e4dccb] bg-white p-6 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div>
              <p className="inline-flex items-center gap-1.5 font-ui text-[15px] font-bold text-[#181818]">
                <Sparkles className="h-4 w-4 text-[#181818]" aria-hidden="true" />
                Zero fake profiles on this station
              </p>
              <p className="mt-1 max-w-xl text-[13px] text-[#6f6a60]">
                Every Travel Pass belongs to a real builder. Issue yours to unlock complementary-skill teammate matching and start boarding crews.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rail-btn-primary mt-4 h-10 shrink-0 px-5 text-[12px] uppercase tracking-wider sm:mt-0 cursor-pointer"
            >
              Issue Travel Pass
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {matches.slice(0, 3).map((m) => (
              <div key={m.pass.id} className="ticket-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-ui text-[15px] font-bold text-[#181818]">{m.pass.name}</p>
                    <p className="text-[12px] text-[#6f6a60]">{m.pass.college || m.pass.location}</p>
                  </div>
                  <span className="rounded bg-[#FFD400] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#181818]">
                    {m.score}%
                  </span>
                </div>
                <p className="mt-2 text-[12px] text-[#5e594f]">{m.reasons.join(' • ')}</p>
                <button
                  type="button"
                  onClick={() => onOpenProfile(m.pass)}
                  className="rail-btn-ghost mt-3 h-9 w-full text-[12px] uppercase cursor-pointer"
                >
                  View Travel Pass
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
