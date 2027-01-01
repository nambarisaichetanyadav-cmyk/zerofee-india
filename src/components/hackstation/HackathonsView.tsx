import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { isClosingWithinDays } from '../../lib/destinations';
import type { Destination } from '../../types/hackstation';
import { TicketCard } from './TicketCard';

interface HackathonsViewProps {
  destinations: Destination[];
  savedIds: Set<string>;
  registeredIds: Set<string>;
  initialTag?: string;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

type SortKey = 'closing_soon' | 'recently_added' | 'highest_prize' | 'most_popular' | 'upcoming';

export function HackathonsView({
  destinations,
  savedIds,
  registeredIds,
  initialTag = '',
  onToggleSave,
  onOpenDetail,
}: HackathonsViewProps) {
  const [query, setQuery] = useState(initialTag);

  useEffect(() => {
    setQuery(initialTag);
  }, [initialTag]);
  const [mode, setMode] = useState<'all' | 'online' | 'offline' | 'hybrid'>('all');
  const [location, setLocation] = useState('');
  const [regStatus, setRegStatus] = useState<'open' | 'closed' | 'all'>('open');
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | '7d' | '30d'>('all');
  const [techFilter, setTechFilter] = useState('');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [prizeOnly, setPrizeOnly] = useState(false);
  const [soloFilter, setSoloFilter] = useState<'all' | 'individual' | 'team'>('all');
  const [feeFilter, setFeeFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('closing_soon');
  const [showFilters, setShowFilters] = useState(false);
  const [visible, setVisible] = useState(18);

  const allHackathons = useMemo(
    () => destinations.filter((d) => d.isHackathon),
    [destinations]
  );

  const cities = useMemo(() => {
    const s = new Set<string>();
    for (const d of allHackathons) {
      if (d.city && d.city.length > 1) s.add(d.city);
    }
    return [...s].sort();
  }, [allHackathons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tf = techFilter.trim().toLowerCase();
    const list = allHackathons.filter((d) => {
      if (mode !== 'all' && d.mode !== mode) return false;
      if (location && (d.city || '').toLowerCase() !== location.toLowerCase()) return false;
      if (regStatus === 'open' && !d.isOpen) return false;
      if (regStatus === 'closed' && d.isOpen) return false;
      if (deadlineFilter === '7d' && !isClosingWithinDays(d, 7)) return false;
      if (deadlineFilter === '30d' && !isClosingWithinDays(d, 30)) return false;
      if (beginnerOnly && !d.isBeginnerFriendly) return false;
      if (prizeOnly && d.prizeNumeric <= 0) return false;
      if (soloFilter === 'individual' && !d.isIndividualAllowed) return false;
      if (soloFilter === 'team' && d.teamSizeLabel.toLowerCase() === 'individual') return false;
      if (feeFilter === 'free' && !d.isFree) return false;
      if (feeFilter === 'paid' && d.isFree) return false;
      if (tf) {
        const matchTech = `${d.title} ${d.tags.join(' ')} ${d.description}`.toLowerCase().includes(tf);
        if (!matchTech) return false;
      }
      if (!q) return true;
      return `${d.title} ${d.organizer} ${d.location} ${d.tags.join(' ')} ${d.description}`.toLowerCase().includes(q);
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'recently_added') {
        return new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime();
      }
      if (sortBy === 'highest_prize') return b.prizeNumeric - a.prizeNumeric;
      if (sortBy === 'most_popular') return b.participantsCount - a.participantsCount;
      if (sortBy === 'upcoming') {
        const sa = a.startsAtIso ? new Date(a.startsAtIso).getTime() : Number.POSITIVE_INFINITY;
        const sb = b.startsAtIso ? new Date(b.startsAtIso).getTime() : Number.POSITIVE_INFINITY;
        return sa - sb;
      }
      const da = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      const db = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      return da - db;
    });
    return sorted;
  }, [allHackathons, mode, location, regStatus, deadlineFilter, beginnerOnly, prizeOnly, soloFilter, feeFilter, techFilter, query, sortBy]);

  function resetAll() {
    setQuery('');
    setMode('all');
    setLocation('');
    setRegStatus('open');
    setDeadlineFilter('all');
    setTechFilter('');
    setBeginnerOnly(false);
    setPrizeOnly(false);
    setSoloFilter('all');
    setFeeFilter('all');
  }

  return (
    <div className="station-container py-10">
      {/* Signage header */}
      <div className="border-b-2 border-[#111111] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#777777]">
          Destinations Timetable
        </p>
        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-[32px] font-bold uppercase tracking-tight text-[#111111] sm:text-[40px]">
            Hackathons
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, theme, city…"
                aria-label="Search hackathons"
                className="h-10 w-full border-2 border-[#111111] bg-white pl-9 pr-3 text-[13px] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="rail-btn-ghost inline-flex h-10 items-center gap-1.5 px-3 text-[12px] uppercase lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Filters
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Filter Rail */}
        <aside className={`${showFilters ? 'block' : 'hidden'} w-full border-2 border-[#111111] bg-white p-4 lg:sticky lg:top-20 lg:block lg:w-[260px] lg:shrink-0`}>
          <div className="flex items-center justify-between border-b-2 border-[#111111] pb-2.5">
            <h2 className="font-display text-[13px] font-bold uppercase tracking-wider">Filters</h2>
            <div className="flex items-center gap-2">
              <button type="button" onClick={resetAll} className="text-[11px] font-bold uppercase underline cursor-pointer">
                Reset
              </button>
              <button type="button" onClick={() => setShowFilters(false)} className="lg:hidden cursor-pointer" aria-label="Close filters">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 text-[12px]">
            <div>
              <label className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Mode</label>
              <div className="grid grid-cols-2 gap-1">
                {(['all', 'online', 'offline', 'hybrid'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`border px-2 py-1.5 font-semibold uppercase cursor-pointer ${
                      mode === m ? 'border-[#111111] bg-[#FFD600] text-[#111111]' : 'border-[#c8c0af] bg-white text-[#444444]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="hk-city" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Location</label>
              <select id="hk-city" value={location} onChange={(e) => setLocation(e.target.value)} className="h-9 w-full border-2 border-[#111111] bg-white px-2 text-[12px]">
                <option value="">All cities</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="hk-status" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Status</label>
                <select id="hk-status" value={regStatus} onChange={(e) => setRegStatus(e.target.value as 'open' | 'closed' | 'all')} className="h-9 w-full border border-[#111111] bg-white px-1.5">
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="all">All</option>
                </select>
              </div>
              <div>
                <label htmlFor="hk-deadline" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Deadline</label>
                <select id="hk-deadline" value={deadlineFilter} onChange={(e) => setDeadlineFilter(e.target.value as 'all' | '7d' | '30d')} className="h-9 w-full border border-[#111111] bg-white px-1.5">
                  <option value="all">Any</option>
                  <option value="7d">≤ 7 days</option>
                  <option value="30d">≤ 30 days</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="hk-tech" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Technology / Theme</label>
              <input
                id="hk-tech"
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                placeholder="AI, Web3, FinTech…"
                className="h-9 w-full border border-[#111111] bg-white px-2.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="hk-team" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Format</label>
                <select id="hk-team" value={soloFilter} onChange={(e) => setSoloFilter(e.target.value as 'all' | 'individual' | 'team')} className="h-9 w-full border border-[#111111] bg-white px-1.5">
                  <option value="all">Any</option>
                  <option value="individual">Solo OK</option>
                  <option value="team">Team</option>
                </select>
              </div>
              <div>
                <label htmlFor="hk-fee" className="mb-1 block font-bold uppercase tracking-wider text-[#555555]">Entry Fee</label>
                <select id="hk-fee" value={feeFilter} onChange={(e) => setFeeFilter(e.target.value as 'all' | 'free' | 'paid')} className="h-9 w-full border border-[#111111] bg-white px-1.5">
                  <option value="all">All</option>
                  <option value="free">Free (₹0)</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-[#d5cdbc] pt-3">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input type="checkbox" checked={beginnerOnly} onChange={(e) => setBeginnerOnly(e.target.checked)} className="h-4 w-4 accent-[#111111]" />
                Beginner-friendly
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input type="checkbox" checked={prizeOnly} onChange={(e) => setPrizeOnly(e.target.checked)} className="h-4 w-4 accent-[#111111]" />
                Listed prize pool
              </label>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#111111] tabular-nums">
              {filtered.length} destinations found
            </p>
            <select
              aria-label="Sort hackathons"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 border-2 border-[#111111] bg-white px-3 font-display text-[12px] font-bold uppercase"
            >
              <option value="closing_soon">Sort: Closing soon</option>
              <option value="recently_added">Sort: Recently added</option>
              <option value="highest_prize">Sort: Highest prize pool</option>
              <option value="most_popular">Sort: Most popular</option>
              <option value="upcoming">Sort: Upcoming</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="border-2 border-[#111111] bg-white p-12 text-center">
              <p className="font-display text-[16px] font-bold uppercase">No matching departures</p>
              <button type="button" onClick={resetAll} className="rail-btn-primary mt-4 px-5 py-2 text-[12px] uppercase cursor-pointer">
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.slice(0, visible).map((d) => (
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
              {visible < filtered.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + 18)}
                    className="rail-btn-dark px-6 py-2.5 text-[12px] uppercase tracking-wider cursor-pointer"
                  >
                    Load more ({filtered.length - visible} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
