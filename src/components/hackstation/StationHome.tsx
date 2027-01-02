import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ChooMascot } from './ChooMascot';
import { NearbySection } from './NearbySection';

function useCountUp(target: number, duration = 650): number {
  const [val, setVal] = useState(target);
  useEffect(() => {
    if (
      target <= 0 ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    ) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - p) ** 3;
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function useScrollReveal() {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<'idle' | 'pending' | 'in'>('idle');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    if (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setState('in');
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setState('in');
      return;
    }
    setState('pending');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState('in');
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    io.observe(el);
    // Fail-safe so content never stays hidden on unusual scroll containers
    const fallback = window.setTimeout(() => setState('in'), 1400);
    return () => {
      io.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const className =
    state === 'pending' ? 'hs-scroll-pending' : state === 'in' ? 'hs-scroll-in' : '';
  return { ref, className };
}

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

function ThumbMedia({
  bannerUrl,
  logoUrl,
  title,
  large = false,
}: {
  bannerUrl: string | null;
  logoUrl: string | null;
  title: string;
  large?: boolean;
}) {
  const [bFail, setBFail] = useState(false);
  const [lFail, setLFail] = useState(false);
  if (bannerUrl && !bFail) {
    return (
      <img
        src={bannerUrl}
        alt={title}
        loading={large ? 'eager' : 'lazy'}
        fetchPriority={large ? 'high' : 'auto'}
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
        onError={() => setBFail(true)}
      />
    );
  }
  if (logoUrl && !lFail) {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-[#181818] ${large ? 'p-6' : 'p-1.5'}`}>
        <img
          src={logoUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={large ? 'h-28 w-28 rounded-xl border border-[#2f2f2f] bg-white object-contain p-2' : 'h-full w-full rounded bg-white object-contain p-0.5'}
          onError={() => setLFail(true)}
        />
      </div>
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0f0f0f] px-3 text-center">
      <span className={`line-clamp-2 font-display font-extrabold uppercase leading-tight text-[#FFD400] ${large ? 'rounded-md border-2 border-[#FFD400] px-4 py-3 text-[22px]' : 'text-[11px]'}`}>
        {title}
      </span>
    </div>
  );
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
  const [spotIdx, setSpotIdx] = useState(0);
  const [spotPaused, setSpotPaused] = useState(false);

  const hackathons = useMemo(() => destinations.filter((d) => d.isHackathon && d.isOpen), [destinations]);
  const events = useMemo(() => destinations.filter((d) => !d.isHackathon && d.isOpen), [destinations]);
  const internshipsCount = useMemo(() => destinations.filter((d) => d.kind === 'internship' && d.isOpen).length, [destinations]);
  const quizzesAndContestsCount = useMemo(() => destinations.filter((d) => !d.isHackathon && d.kind !== 'internship' && d.isOpen).length, [destinations]);
  const closingWeekCount = useMemo(() => hackathons.filter((d) => isClosingWithinDays(d, 7)).length, [hackathons]);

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

  const featuredList = useMemo(
    () => [...hackathons].sort((a, b) => b.prizeNumeric - a.prizeNumeric || b.participantsCount - a.participantsCount).slice(0, 4),
    [hackathons]
  );
  useEffect(() => {
    if (featuredList.length < 2 || spotPaused) return;
    const id = window.setInterval(() => {
      setSpotIdx((i) => (i + 1) % featuredList.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [featuredList.length, spotPaused]);

  const activeSpotIdx = featuredList.length > 0 ? spotIdx % featuredList.length : 0;
  const heroFeatured = featuredList[activeSpotIdx] || null;
  const sideFeatured = featuredList.filter((_, i) => i !== activeSpotIdx).slice(0, 3);

  // Preload all spotlight banners in the background so slide rotation never flashes blank
  useEffect(() => {
    if (featuredList.length < 2) return;
    const nextIdx = (activeSpotIdx + 1) % featuredList.length;
    const nextUrl = featuredList[nextIdx]?.bannerUrl || featuredList[nextIdx]?.logoUrl;
    if (!nextUrl) return;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = nextUrl;
  }, [activeSpotIdx, featuredList]);

  const cHack = useCountUp(hackathons.length);
  const cInt = useCountUp(internshipsCount);
  const cQuiz = useCountUp(quizzesAndContestsCount);
  const cClose = useCountUp(closingWeekCount);

  const rvP1 = useScrollReveal();
  const rvP2 = useScrollReveal();
  const rvTracks = useScrollReveal();
  const rvBoard = useScrollReveal();
  const rvP3 = useScrollReveal();
  const rvCrew = useScrollReveal();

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
    if (discoverTab === 'new') return [...hackathons].sort((a, b) => new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime()).slice(0, 6);
    if (discoverTab === 'online') return hackathons.filter((d) => d.mode === 'online').slice(0, 6);
    if (discoverTab === 'offline') return hackathons.filter((d) => d.mode !== 'online').slice(0, 6);
    if (discoverTab === 'prizes') return [...hackathons].filter((d) => d.prizeNumeric > 0).sort((a, b) => b.prizeNumeric - a.prizeNumeric).slice(0, 6);
    return [...hackathons].sort((a, b) => b.participantsCount - a.participantsCount).slice(0, 6);
  }, [hackathons, discoverTab]);

  const liveDepartures = useMemo(() => hackathons.slice(0, 7), [hackathons]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;
    return {
      hackathons: hackathons.filter((d) => d.title.toLowerCase().includes(q) || d.organizer.toLowerCase().includes(q) || d.tags.some((t) => t.toLowerCase().includes(q)) || (d.city || '').toLowerCase().includes(q)).slice(0, 4),
      events: events.filter((d) => d.title.toLowerCase().includes(q) || d.kind.toLowerCase().includes(q) || d.organizer.toLowerCase().includes(q)).slice(0, 3),
      people: profiles.filter((p) => p.name.toLowerCase().includes(q) || p.college.toLowerCase().includes(q) || p.skills.some((s) => s.toLowerCase().includes(q))).slice(0, 3),
    };
  }, [searchQuery, hackathons, events, profiles]);

  return (
    <div className="bg-[#0a0a0a] pb-16 text-white">
      {/* Vintage Railway Terminal & Express Locomotive Banner — Cozy Starry Night */}
      <div className="w-full overflow-hidden bg-[#0a0a0a]" aria-hidden="true">
        <svg viewBox="0 0 1440 108" className="block h-[74px] w-full sm:h-[96px]" preserveAspectRatio="xMidYMax slice">
          <rect width="1440" height="108" fill="#0a0a0a" />
          {/* Twinkling tiny golden & white night stars */}
          <g fill="#FFD400">
            <circle cx="96" cy="18" r="1.5" className="hs-star" />
            <circle cx="238" cy="24" r="1.2" className="hs-star-delay" />
            <circle cx="404" cy="16" r="1.6" className="hs-star" />
            <circle cx="510" cy="28" r="1.1" className="hs-star-delay" />
            <circle cx="912" cy="22" r="1.4" className="hs-star" />
            <circle cx="1018" cy="14" r="1.6" className="hs-star-delay" />
            <circle cx="1186" cy="26" r="1.2" className="hs-star" />
            <circle cx="1312" cy="16" r="1.5" className="hs-star-delay" />
          </g>
          <g fill="#FFFFFF" opacity="0.65">
            <circle cx="164" cy="14" r="1" className="hs-star-delay" />
            <circle cx="316" cy="30" r="1" className="hs-star" />
            <circle cx="468" cy="12" r="1.2" className="hs-star-delay" />
            <circle cx="858" cy="18" r="1" className="hs-star" />
            <circle cx="972" cy="30" r="1.1" className="hs-star-delay" />
            <circle cx="1264" cy="22" r="1" className="hs-star" />
          </g>
          {/* Cozy glowing crescent moon */}
          <g transform="translate(1248,18)">
            <circle cx="12" cy="12" r="10" fill="#FFD400" opacity="0.92" />
            <circle cx="16" cy="9" r="8.5" fill="#0a0a0a" />
          </g>
          <g fill="#161616">
            <rect x="20" y="54" width="52" height="54" />
            <rect x="86" y="40" width="44" height="68" />
            <rect x="148" y="60" width="76" height="48" />
            <rect x="244" y="46" width="54" height="62" />
            <rect x="318" y="56" width="84" height="52" />
            <rect x="424" y="48" width="60" height="60" />
            <rect x="956" y="50" width="62" height="58" />
            <rect x="1038" y="42" width="48" height="66" />
            <rect x="1104" y="58" width="78" height="50" />
            <rect x="1202" y="46" width="54" height="62" />
            <rect x="1276" y="54" width="70" height="54" />
            <rect x="1364" y="38" width="58" height="70" />
          </g>
          <g fill="#FFD400" opacity="0.65">
            <rect x="32" y="64" width="4" height="5" />
            <rect x="44" y="64" width="4" height="5" />
            <rect x="98" y="50" width="4" height="5" />
            <rect x="110" y="66" width="4" height="5" />
            <rect x="170" y="70" width="4" height="5" />
            <rect x="192" y="70" width="4" height="5" />
            <rect x="260" y="56" width="4" height="5" />
            <rect x="342" y="66" width="4" height="5" />
            <rect x="974" y="60" width="4" height="5" />
            <rect x="1052" y="52" width="4" height="5" />
            <rect x="1126" y="68" width="4" height="5" />
            <rect x="1218" y="58" width="4" height="5" />
            <rect x="1378" y="48" width="4" height="5" />
            <rect x="1394" y="62" width="4" height="5" />
          </g>
          <path d="M555 104 L555 68 A165 54 0 0 1 885 68 L885 104 Z" fill="#18160e" stroke="#FFD400" strokeWidth="1.5" />
          <path d="M598 104 A122 40 0 0 1 842 104" fill="#FFD400" opacity="0.12" />
          <rect x="700" y="16" width="40" height="40" fill="#121212" stroke="#FFD400" strokeWidth="1.2" />
          <polygon points="696,16 720,4 744,16" fill="#FFD400" />
          <circle cx="720" cy="36" r="11" fill="#0a0a0a" stroke="#FFD400" strokeWidth="1.5" />
          <line x1="720" y1="36" x2="720" y2="29" stroke="#FFD400" strokeWidth="1.5" />
          <line x1="720" y1="36" x2="726" y2="36" stroke="#FFD400" strokeWidth="1.5" />
          <g stroke="#FFD400" strokeWidth="1" opacity="0.35">
            <line x1="636" y1="62" x2="636" y2="104" />
            <line x1="678" y1="54" x2="678" y2="104" />
            <line x1="720" y1="56" x2="720" y2="104" />
            <line x1="762" y1="54" x2="762" y2="104" />
            <line x1="804" y1="62" x2="804" y2="104" />
          </g>
          <g transform="translate(80,76)">
            <rect x="0" y="6" width="96" height="18" rx="3" fill="#111" stroke="#FFD400" strokeWidth="1" />
            <rect x="104" y="6" width="96" height="18" rx="3" fill="#111" stroke="#FFD400" strokeWidth="1" />
            <path d="M208,24 L208,6 L262,6 Q284,6 290,24 Z" fill="#FFD400" />
            <rect x="256" y="10" width="16" height="7" rx="1" fill="#0a0a0a" />
            <g fill="#FFD400">
              <rect x="10" y="10" width="14" height="6" rx="1" />
              <rect x="30" y="10" width="14" height="6" rx="1" />
              <rect x="50" y="10" width="14" height="6" rx="1" />
              <rect x="70" y="10" width="14" height="6" rx="1" />
              <rect x="114" y="10" width="14" height="6" rx="1" />
              <rect x="134" y="10" width="14" height="6" rx="1" />
              <rect x="154" y="10" width="14" height="6" rx="1" />
              <rect x="174" y="10" width="14" height="6" rx="1" />
            </g>
            <polygon points="290,18 390,8 390,28" fill="#FFD400" opacity="0.18" />
          </g>
          <g transform="translate(1155,44)">
            <rect x="8" y="8" width="4" height="52" fill="#2e2e2e" />
            <rect x="2" y="2" width="16" height="24" rx="4" fill="#141414" stroke="#FFD400" strokeWidth="1.2" />
            <circle cx="10" cy="9" r="3" fill="#ffffff" opacity="0.8" />
            <circle cx="10" cy="19" r="3" fill="#FFD400" className="hs-signal-lamp" />
          </g>
          <line x1="0" y1="104" x2="1440" y2="104" stroke="#FFD400" strokeWidth="2" strokeDasharray="12 7" />
        </svg>
      </div>

      {/* HERO */}
      <section className="border-b border-[#222222] bg-[#0a0a0a]">
        <div className="station-container py-9 sm:py-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="hs-reveal flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD400]/50 bg-[#141414] px-3 py-1 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#FFD400]">
                  <span className="hs-signal-lamp h-2 w-2 rounded-full bg-[#FFD400]" aria-hidden="true" />
                  <span>{destinations.length} Free (₹0) Live Opportunities</span>
                </div>
                <span className="inline-flex items-center rounded-full border border-[#333333] bg-[#141414] px-3 py-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-white">
                  MVGR Students · @mvgrce.edu.in
                </span>
              </div>

              <h1 className="hs-reveal-2 mt-4 font-display text-[44px] font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-[58px] lg:text-[66px]">
                YOUR NEXT BIG IDEA{' '}
                <span className="relative inline-block text-[#FFD400]">
                  DEPARTS HERE.
                  <span className="hs-signal-line absolute -bottom-1 left-0 h-[3px] w-full bg-[#FFD400]" aria-hidden="true" />
                </span>
              </h1>

              <p className="hs-reveal-3 mt-4 max-w-2xl text-[15px] leading-relaxed text-[#c4c4c4] sm:text-[16px]">
                Discover <span className="hs-stamp-chip">₹0 Free</span> hackathons, <span className="hs-stamp-chip">Internships</span>, <span className="hs-stamp-chip">Quizzes</span> &amp; <span className="hs-stamp-chip">Contests</span> auto-synced daily — and board the right crew for your next build.
              </p>

              {/* Search Bar */}
              <div className="relative mt-6 max-w-2xl">
                <div className="flex items-center rounded-xl border border-[#303030] bg-[#141414] px-2 focus-within:border-[#FFD400]">
                  <Search className="ml-2 h-4 w-4 shrink-0 text-[#FFD400]" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search hackathons, cities…"
                    aria-label="Universal station search"
                    className="h-12 w-full bg-transparent px-3 text-[14px] text-white placeholder:text-[#737373] focus:outline-none"
                  />
                  <kbd className="mr-2 hidden rounded border border-[#333333] bg-[#1c1c1c] px-1.5 py-0.5 font-mono-num text-[11px] text-[#a3a3a3] sm:inline-block">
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
                  <div className="absolute inset-x-0 top-full z-30 mt-1.5 rounded-xl border border-[#333333] bg-[#141414] p-3 shadow-2xl">
                    {searchResults.hackathons.length === 0 && searchResults.events.length === 0 && searchResults.people.length === 0 ? (
                      <p className="px-2 py-3 text-[13px] text-[#a3a3a3]">No matches at the station for “{searchQuery}”.</p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {searchResults.hackathons.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFD400]">Hackathons</p>
                            {searchResults.hackathons.map((h) => (
                              <button key={h.id} type="button" onMouseDown={() => onOpenDetail(h)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#1f1f1f] cursor-pointer">
                                <span className="truncate font-semibold text-white">{h.title}</span>
                                <span className="shrink-0 font-mono-num text-[11px] text-[#a3a3a3]">{h.platform}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.events.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFD400]">Internships, Quizzes &amp; Contests</p>
                            {searchResults.events.map((ev) => (
                              <button key={ev.id} type="button" onMouseDown={() => onOpenDetail(ev)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#1f1f1f] cursor-pointer">
                                <span className="truncate font-semibold text-white">{ev.title}</span>
                                <span className="shrink-0 text-[11px] uppercase text-[#a3a3a3]">{ev.kind}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.people.length > 0 && (
                          <div>
                            <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFD400]">Builders</p>
                            {searchResults.people.map((p) => (
                              <button key={p.id} type="button" onMouseDown={() => onOpenProfile(p)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-[#1f1f1f] cursor-pointer">
                                <span className="truncate font-semibold text-white">{p.name}</span>
                                <span className="shrink-0 text-[11px] text-[#a3a3a3]">{p.skills.slice(0, 2).join(', ')}</span>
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
                <button type="button" onClick={() => onNavigate('hackathons')} className="rail-btn-primary h-11 gap-2 px-5 text-[13px] uppercase tracking-wider cursor-pointer">
                  <span>Explore Hackathons</span>
                  <ArrowRight className="hs-arrow-nudge h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onNavigate('crew')} className="rail-btn-ghost h-11 gap-2 px-5 text-[13px] uppercase tracking-wider cursor-pointer">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Find Your Crew</span>
                </button>
                <span className="hidden items-center gap-1.5 font-mono-num text-[11px] text-[#737373] md:inline-flex">
                  <kbd className="rounded border border-[#333333] bg-[#141414] px-1.5 py-0.5 text-[10px] text-[#d4d4d4]">Ctrl K</kbd>
                  <span>Quick jump</span>
                </span>
              </div>
            </div>

            {/* Station Status Board with Choo mascot peeking warmly */}
            <div className="relative lg:col-span-4">
              <div className="pointer-events-none absolute -top-[58px] right-4 z-10 hidden sm:block">
                <ChooMascot size={62} mood="wave" className="hs-bob" label="Choo waving hello" />
              </div>
              <div className="overflow-hidden rounded-xl border border-[#2f2f2f] bg-[#141414]" style={{ contain: 'layout paint' }}>
                <div className="hs-hazard-bar" aria-hidden="true" />
                <div className="flex items-center justify-between border-b border-[#2a2a2a] bg-[#1a1a1a] px-4 py-3">
                  <span className="font-display text-[15px] font-bold uppercase tracking-widest text-[#FFD400]">Station Status</span>
                  <div className="barcode-strip-light" aria-hidden="true" />
                </div>
                <div className="grid grid-cols-2 divide-x divide-y divide-[#262626]">
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#737373]">Hackathons</p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-white">{cHack}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#737373]">Internships</p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-white">{cInt}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#737373]">Quizzes &amp; Contests</p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-white">{cQuiz}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#737373]">Closing &lt; 7d</p>
                    <p className="mt-0.5 font-display text-[32px] font-extrabold leading-none tabular-nums text-[#FFD400]">{cClose}</p>
                  </div>
                </div>
                <div className="bg-[#FFD400] px-4 py-2 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#0a0a0a]">
                  {activeSources.length} live sources · ₹0 free enforced daily
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM 1 — FEATURED OPPORTUNITIES */}
      {heroFeatured && (
        <section ref={rvP1.ref} className={`station-container mt-12 ${rvP1.className}`}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="platform-badge">1</span>
                <div className="leading-none">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#737373]">Platform</p>
                  <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#FFD400]">Featured</p>
                </div>
              </div>
              <h2 className="mt-2 font-display text-[34px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[42px]">
                Featured Opportunities
              </h2>
              <p className="mt-1 text-[13px] text-[#a3a3a3]">Biggest prize pools and most popular free hackathons still open for registration.</p>
            </div>
            <button type="button" onClick={() => onNavigate('hackathons')} className="hs-link-underline font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400] cursor-pointer">
              See all by prize →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <article
              onMouseEnter={() => setSpotPaused(true)}
              onMouseLeave={() => setSpotPaused(false)}
              onClick={() => onOpenDetail(heroFeatured)}
              className={`ticket-card flex cursor-pointer flex-col overflow-hidden lg:col-span-7 ${spotPaused ? 'hs-spotlight-paused' : ''}`}
            >
              <div className="grid flex-1 grid-cols-1 sm:grid-cols-12">
                <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden bg-[#101010] sm:col-span-6">
                  <ThumbMedia bannerUrl={heroFeatured.bannerUrl} logoUrl={heroFeatured.logoUrl} title={heroFeatured.title} large />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[#333] bg-[#0a0a0a]/90 px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-white">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FFD400]" aria-hidden="true" />
                    Open
                  </span>
                </div>
                <div className="flex flex-col p-5 sm:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#FFD400]">
                      {heroFeatured.kind} · {heroFeatured.mode}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(heroFeatured.id);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#333333] bg-[#1a1a1a] hover:border-[#FFD400] cursor-pointer"
                      aria-label="Save featured hackathon"
                    >
                      <Bookmark className={`h-4 w-4 ${savedIds.has(heroFeatured.id) ? 'fill-[#FFD400] stroke-[#FFD400]' : 'text-white'}`} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-[12px] font-medium text-[#a3a3a3]">{heroFeatured.organizer}</p>
                  <h3 className="mt-2 font-display text-[28px] font-extrabold uppercase leading-[0.98] text-white">{heroFeatured.title}</h3>
                  <p className="mt-2 line-clamp-2 text-[13px] text-[#a3a3a3]">{heroFeatured.description}</p>
                  <div className="mt-auto flex flex-col gap-1 pt-4 text-[12px] text-[#d4d4d4]">
                    <span className="inline-flex items-center gap-1.5">
                      {heroFeatured.mode === 'online' ? <Globe className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" /> : <MapPin className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" />}
                      {heroFeatured.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" />
                      {heroFeatured.teamSizeLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ticket-stub-divider flex items-center justify-between gap-4 bg-[#101010] px-5 py-3.5">
                <div className="flex items-start gap-7">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">Prize Pool</p>
                    <p className="mt-0.5 font-ui text-[18px] font-bold text-white tabular-nums">{heroFeatured.prizeShort}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">Closes</p>
                    <p className="mt-0.5 font-display text-[22px] font-bold leading-none text-[#FFD400] tabular-nums">{heroFeatured.closeDate}</p>
                    <p className="text-[11px] font-medium text-[#a3a3a3]">{heroFeatured.closeSub}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="ticket-barcode-tall hidden sm:block" aria-hidden="true" />
                  <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold uppercase tracking-wider text-[#FFD400]">
                    Details <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </div>
              {/* Spotlight playback progress rail */}
              <div className="h-[3px] w-full bg-[#222222]" aria-hidden="true">
                <div key={activeSpotIdx} className="hs-spotlight-bar h-full w-full bg-[#FFD400]" />
              </div>
            </article>

            <div className="flex flex-col gap-3 lg:col-span-5">
              {/* Spotlight indicator dots */}
              <div className="flex items-center justify-between px-0.5 text-[10px] font-mono-num uppercase tracking-widest text-[#8a8a8a]">
                <span>Spotlight {activeSpotIdx + 1} / {featuredList.length}</span>
                <div className="flex items-center gap-1.5">
                  {featuredList.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSpotIdx(i)}
                      aria-label={`Show spotlight ${i + 1}: ${f.title}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${i === activeSpotIdx ? 'w-5 bg-[#FFD400]' : 'w-1.5 bg-[#3a3a3a] hover:bg-[#737373]'}`}
                    />
                  ))}
                </div>
              </div>
              {sideFeatured.map((item) => (
                <article key={item.id} onClick={() => onOpenDetail(item)} className="ticket-card flex cursor-pointer items-stretch overflow-hidden">
                  <div className="flex min-w-0 flex-1 items-center gap-3 p-3.5">
                    <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#101010]">
                      <ThumbMedia bannerUrl={item.bannerUrl} logoUrl={item.logoUrl} title={item.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] text-[#737373]">{item.organizer}</p>
                      <h3 className="truncate font-ui text-[14px] font-bold text-white">{item.title}</h3>
                      <p className="mt-0.5 truncate text-[11px] text-[#a3a3a3]">
                        {item.mode === 'online' ? 'Online' : item.city || item.location} · {item.prizeShort}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(item.id);
                      }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#333] bg-[#1a1a1a] hover:border-[#FFD400] cursor-pointer"
                      aria-label={`Save ${item.title}`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${savedIds.has(item.id) ? 'fill-[#FFD400] stroke-[#FFD400]' : 'text-[#d4d4d4]'}`} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="ticket-stub-vdivider flex w-[84px] shrink-0 flex-col items-center justify-center bg-[#101010] px-2 text-center">
                    <p className="text-[8px] font-bold uppercase tracking-widest text-[#737373]">Closes</p>
                    <p className="mt-0.5 font-display text-[18px] font-bold leading-none text-[#FFD400] tabular-nums">{item.closeDate}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-[#a3a3a3]">{item.closeSub}</p>
                  </div>
                </article>
              ))}
              <button type="button" onClick={() => onNavigate('hackathons')} className="rail-btn-ghost mt-auto h-11 w-full text-[13px] uppercase tracking-wider cursor-pointer">
                Explore All Hackathons
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PLATFORM 2 — DISCOVER HACKATHONS */}
      <section ref={rvP2.ref} className={`station-container mt-14 ${rvP2.className}`}>
        <div className="mb-5">
          <div className="flex items-center gap-2.5">
            <span className="platform-badge">2</span>
            <div className="leading-none">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#737373]">Platform</p>
              <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#FFD400]">Departures</p>
            </div>
          </div>
          <h2 className="mt-2 font-display text-[34px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[42px]">
            Discover Hackathons
          </h2>
          <p className="mt-1 text-[13px] text-[#a3a3a3]">Open ₹0 free events, sorted the way you need. Save any ticket to track it later.</p>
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
                    active ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#2f2f2f] bg-[#141414] text-[#d4d4d4] hover:border-[#FFD400]'
                  }`}
                >
                  <span>{label}</span>
                  <span className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] ${active ? 'bg-[#0a0a0a] text-[#FFD400]' : 'bg-[#222222] text-[#a3a3a3]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => onNavigate('hackathons')} className="hs-link-underline font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400] cursor-pointer">
            View all {hackathons.length} →
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {discoverItems.map((d, idx) => (
            <TicketCard key={d.id} destination={d} priority={idx < 2} saved={savedIds.has(d.id)} registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
          ))}
        </div>
      </section>

      {/* POPULAR TRACKS */}
      <section ref={rvTracks.ref} className={`station-container mt-14 ${rvTracks.className}`}>
        <div className="mb-4 flex items-end justify-between border-b border-[#262626] pb-2">
          <h2 className="font-display text-[26px] font-extrabold uppercase tracking-tight text-white">Popular Routes &amp; Tracks</h2>
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-widest text-[#737373]">Filter by theme</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {POPULAR_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => onSelectCategory(cat.tag)}
              className="group flex flex-col justify-between rounded-xl border border-[#2a2a2a] bg-[#141414] p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#FFD400] hover:bg-[#FFD400] cursor-pointer"
            >
              <span className="font-mono-num text-[10px] font-semibold text-[#737373] group-hover:text-[#0a0a0a]">TRK 0{idx + 1}</span>
              <span className="mt-2 font-ui text-[14px] font-bold text-white group-hover:text-[#0a0a0a]">{cat.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* LIVE DEPARTURES BOARD + DAILY AI SYNC BAR */}
      <section ref={rvBoard.ref} className={`station-container mt-14 ${rvBoard.className}`}>
        <DepartureBoard
          destinations={liveDepartures}
          subtitle={`AUTO-SYNCED DAILY FROM ${activeSources.length} TRUSTED SOURCES${syncMeta ? ` · ${syncMeta.totalPaidFilteredOut} PAID BLOCKED` : ''}`}
          onSelect={onOpenDetail}
          onViewAll={() => onNavigate('hackathons')}
        />

        <div className="mt-3 rounded-xl border border-[#2a2a2a] bg-[#141414] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FFD400] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#0a0a0a]">
                Daily AI Sync Active
              </span>
              <span className="text-[12px] font-semibold text-white">
                {syncMeta?.aiMode === 'gemini' ? 'Gemini 2.0 Flash Fee & Expiry Audit' : syncMeta?.aiMode === 'openai' ? 'OpenAI gpt-4o-mini Fee & Expiry Audit' : 'Zero-Fee & Completed-Deadline Auto-Deletion'}
              </span>
            </div>
            <span className="font-mono-num text-[11px] text-[#a3a3a3]">
              {syncMeta?.scheduleLabel || 'Daily at 05:30 IST (00:00 UTC) + auto-prune on visit'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeSources.map(([src, count]) => (
              <span key={src} className="inline-flex items-center gap-1.5 rounded-full border border-[#2e2e2e] bg-[#1a1a1a] px-2.5 py-1 text-[11px] font-semibold text-white">
                <span>{src === 'Unstop' ? 'Unstop (Dare2Compete)' : src}</span>
                <span className="rounded-full bg-[#FFD400] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#0a0a0a]">{count}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM 3 — INTERNSHIPS, QUIZZES & CONTESTS */}
      <section ref={rvP3.ref} className={`station-container mt-14 ${rvP3.className}`}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="platform-badge">3</span>
              <div className="leading-none">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#737373]">Platform</p>
                <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#FFD400]">More Tracks</p>
              </div>
            </div>
            <h2 className="mt-2 font-display text-[32px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[38px]">
              Internships, Quizzes &amp; Contests
            </h2>
          </div>
          <button type="button" onClick={() => onNavigate('events')} className="hs-link-underline font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400] cursor-pointer">
            View all {events.length} →
          </button>
        </div>
        <div className="flex flex-col gap-3.5">
          {events.slice(0, 3).map((d) => (
            <TicketCard key={d.id} destination={d} saved={savedIds.has(d.id)} registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
          ))}
        </div>
      </section>

      {/* PLATFORM 4 — NEARBY HACKATHONS, INTERNSHIPS & QUIZZES */}
      <NearbySection
        destinations={destinations}
        savedIds={savedIds}
        registeredIds={registeredIds}
        onToggleSave={onToggleSave}
        onOpenDetail={onOpenDetail}
      />

      {/* RECOMMENDED TEAMMATES */}
      <section ref={rvCrew.ref} className={`station-container mt-14 ${rvCrew.className}`}>
        <div className="mb-4 flex items-end justify-between border-b border-[#262626] pb-2">
          <h2 className="font-display text-[26px] font-extrabold uppercase tracking-tight text-white">Recommended Teammates</h2>
          <button type="button" onClick={() => onNavigate('crew')} className="hs-link-underline font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400] cursor-pointer">
            Team Finder →
          </button>
        </div>
        {matches.length === 0 ? (
          <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="flex items-center gap-4">
              <ChooMascot size={64} mood="ticket" className="hs-bob hidden sm:block" />
              <div>
                <p className="inline-flex items-center gap-1.5 font-ui text-[15px] font-bold text-white">
                  <Sparkles className="h-4 w-4 text-[#FFD400]" aria-hidden="true" />
                  MVGR Cross-Branch Teams · @mvgrce.edu.in
                </p>
                <p className="mt-1 max-w-xl text-[13px] text-[#a3a3a3]">
                  Sign in with your MVGR university email to team up across CSE, CSM, CSD, ECE, EEE, MECH, CIVIL, CHEM, IT &amp; MBA — zero fake profiles.
                </p>
              </div>
            </div>
            <button type="button" onClick={onOpenAuth} className="rail-btn-primary mt-4 h-10 shrink-0 px-5 text-[12px] uppercase tracking-wider sm:mt-0 cursor-pointer">
              Sign In (@mvgrce.edu.in)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {matches.slice(0, 3).map((m) => (
              <div key={m.pass.id} className="ticket-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-ui text-[15px] font-bold text-white">{m.pass.name}</p>
                    <p className="text-[12px] text-[#a3a3a3]">{m.pass.college || m.pass.location}</p>
                  </div>
                  <span className="rounded bg-[#FFD400] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[#0a0a0a]">{m.score}%</span>
                </div>
                <p className="mt-2 text-[12px] text-[#a3a3a3]">{m.reasons.join(' • ')}</p>
                <button type="button" onClick={() => onOpenProfile(m.pass)} className="rail-btn-ghost mt-3 h-9 w-full text-[12px] uppercase cursor-pointer">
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
