import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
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

type SortKey = 'recommended' | 'closing_soon' | 'recently_added' | 'highest_prize' | 'most_popular';

const THEME_CHIPS = [
  { label: 'AI / ML', value: 'ai' },
  { label: 'Web & App', value: 'web' },
  { label: 'Web3', value: 'web3' },
  { label: 'FinTech', value: 'fintech' },
  { label: 'HealthTech', value: 'health' },
  { label: 'EdTech', value: 'edtech' },
  { label: 'Cybersecurity', value: 'cyber' },
  { label: 'Open Innovation', value: 'innovation' },
  { label: 'Data Science', value: 'data' },
  { label: 'Design / UI', value: 'design' },
];

export function HackathonsView({
  destinations,
  savedIds,
  registeredIds,
  initialTag = '',
  onToggleSave,
  onOpenDetail,
}: HackathonsViewProps) {
  const [query, setQuery] = useState(initialTag);
  const [mode, setMode] = useState<'all' | 'online' | 'offline' | 'hybrid'>('all');
  const [location, setLocation] = useState('');
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | '7d' | '30d'>('all');
  const [themeChip, setThemeChip] = useState('');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [prizeOnly, setPrizeOnly] = useState(false);
  const [soloFilter, setSoloFilter] = useState<'all' | 'individual' | 'team'>('all');
  const [moreOpen, setMoreOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('recommended');
  const [showFilters, setShowFilters] = useState(false);
  const [visible, setVisible] = useState(24);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(initialTag);
  }, [initialTag]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allHackathons = useMemo(
    () => destinations.filter((d) => d.isHackathon && d.isFree && d.isOpen),
    [destinations]
  );

  const cities = useMemo(() => {
    const s = new Set<string>();
    for (const d of allHackathons) {
      if (d.city && d.city.length > 1) s.add(d.city);
    }
    return [...s].sort();
  }, [allHackathons]);

  const activeFilterCount =
    (mode !== 'all' ? 1 : 0) +
    (location ? 1 : 0) +
    (deadlineFilter !== 'all' ? 1 : 0) +
    (themeChip ? 1 : 0) +
    (beginnerOnly ? 1 : 0) +
    (prizeOnly ? 1 : 0) +
    (soloFilter !== 'all' ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allHackathons.filter((d) => {
      if (mode !== 'all' && d.mode !== mode) return false;
      if (location && !(d.city || d.location).toLowerCase().includes(location.toLowerCase())) return false;
      if (deadlineFilter === '7d' && !isClosingWithinDays(d, 7)) return false;
      if (deadlineFilter === '30d' && !isClosingWithinDays(d, 30)) return false;
      if (beginnerOnly && !d.isBeginnerFriendly) return false;
      if (prizeOnly && d.prizeNumeric <= 0) return false;
      if (soloFilter === 'individual' && !d.isIndividualAllowed) return false;
      if (soloFilter === 'team' && d.teamSizeLabel.toLowerCase() === 'individual') return false;
      if (themeChip) {
        const hay = `${d.title} ${d.tags.join(' ')} ${d.description}`.toLowerCase();
        if (!hay.includes(themeChip)) return false;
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
      // Recommended & closing_soon prioritize closing soon + popularity
      const da = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      const db = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return b.participantsCount - a.participantsCount;
    });
    return sorted;
  }, [allHackathons, mode, location, deadlineFilter, beginnerOnly, prizeOnly, soloFilter, themeChip, query, sortBy]);

  function resetAll() {
    setQuery('');
    setMode('all');
    setLocation('');
    setDeadlineFilter('all');
    setThemeChip('');
    setBeginnerOnly(false);
    setPrizeOnly(false);
    setSoloFilter('all');
  }

  const progressPct = filtered.length > 0 ? Math.min(100, Math.round((Math.min(visible, filtered.length) / filtered.length) * 100)) : 0;

  return (
    <div className="station-container py-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Soft Paper Left Filter Sidebar */}
        <aside
          className={`${showFilters ? 'block' : 'hidden'} w-full rounded-xl border border-[#e4dccb] bg-white p-4 shadow-sm lg:sticky lg:top-20 lg:block lg:w-[258px] lg:shrink-0`}
        >
          <div className="flex items-center justify-between border-b border-[#efe9dc] pb-2.5">
            <h2 className="font-display text-[17px] font-bold uppercase tracking-wide text-[#181818]">
              Filters
            </h2>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-[11px] font-semibold text-[#C93B2B] hover:underline cursor-pointer"
                >
                  Clear all ({activeFilterCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="lg:hidden cursor-pointer"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-5 text-[12px]">
            {/* Location */}
            <div>
              <label htmlFor="hk-city" className="mb-1.5 block text-[12px] font-semibold text-[#181818]">
                Location
              </label>
              <input
                id="hk-city"
                list="hk-city-list"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Type a city…"
                className="h-9 w-full rounded-lg border border-[#dcd2bf] bg-[#fdfbf7] px-3 text-[12px] focus:border-[#181818] focus:outline-none"
              />
              <datalist id="hk-city-list">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
              <button
                type="button"
                onClick={() => setMode('offline')}
                className="mt-2 inline-flex items-center gap-1 whitespace-nowrap text-left text-[11px] font-semibold text-[#C93B2B] hover:underline cursor-pointer"
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Browse in-person cities
              </button>
            </div>

            {/* Online / Offline / Hybrid */}
            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-[#181818]">Online or in person</p>
              <div className="flex flex-wrap gap-1.5">
                {(['online', 'offline', 'hybrid'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(mode === m ? 'all' : m)}
                    className={`rounded-lg border px-2.5 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      mode === m
                        ? 'border-[#181818] bg-[#181818] text-white'
                        : 'border-[#dcd2bf] bg-white text-[#4b473f] hover:border-[#181818]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Registration deadline */}
            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-[#181818]">Registration deadline</p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'Any time'],
                    ['7d', 'This week'],
                    ['30d', 'This month'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDeadlineFilter(id)}
                    className={`rounded-lg border px-2.5 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      deadlineFilter === id
                        ? 'border-[#181818] bg-[#181818] text-white'
                        : 'border-[#dcd2bf] bg-white text-[#4b473f] hover:border-[#181818]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Technology & theme */}
            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-[#181818]">Technology &amp; theme</p>
              <div className="flex flex-wrap gap-1.5">
                {THEME_CHIPS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setThemeChip(themeChip === t.value ? '' : t.value)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors ${
                      themeChip === t.value
                        ? 'border-[#181818] bg-[#FFD400] text-[#181818]'
                        : 'border-[#e4dccb] bg-white text-[#4b473f] hover:border-[#181818]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible More filters */}
            <div className="border-t border-[#efe9dc] pt-3">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                className="flex w-full items-center justify-between text-[12px] font-semibold text-[#181818] cursor-pointer"
              >
                <span>More filters</span>
                {moreOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              {moreOpen && (
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label htmlFor="hk-team" className="mb-1 block text-[11px] font-semibold text-[#6f6a60]">
                      Participation
                    </label>
                    <select
                      id="hk-team"
                      value={soloFilter}
                      onChange={(e) => setSoloFilter(e.target.value as 'all' | 'individual' | 'team')}
                      className="h-9 w-full rounded-lg border border-[#dcd2bf] bg-white px-2 text-[12px]"
                    >
                      <option value="all">Solo or team</option>
                      <option value="individual">Solo friendly</option>
                      <option value="team">Team required</option>
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#3d3a34]">
                    <input type="checkbox" checked={beginnerOnly} onChange={(e) => setBeginnerOnly(e.target.checked)} className="h-4 w-4 accent-[#181818]" />
                    Beginner-friendly
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#3d3a34]">
                    <input type="checkbox" checked={prizeOnly} onChange={(e) => setPrizeOnly(e.target.checked)} className="h-4 w-4 accent-[#181818]" />
                    Has cash prize pool
                  </label>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Main Results */}
        <div className="min-w-0 flex-1">
          {/* Top Search & Sort Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-[220px] flex-1 items-center rounded-xl border border-[#dcd2bf] bg-white px-3 shadow-xs focus-within:border-[#181818]">
              <Search className="h-4 w-4 shrink-0 text-[#8e887c]" aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, technology, organizer or city…"
                aria-label="Search hackathons"
                className="h-10 w-full bg-transparent px-2.5 text-[13px] text-[#181818] placeholder:text-[#8e887c] focus:outline-none"
              />
              <kbd className="hidden rounded border border-[#e4dccb] bg-[#faf7f0] px-1.5 py-0.5 font-mono-num text-[10px] text-[#7c766a] sm:inline-block">
                /
              </kbd>
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="rail-btn-ghost h-10 gap-1.5 px-3 text-[12px] uppercase lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Filters
            </button>
            <select
              aria-label="Sort hackathons"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-10 rounded-xl border border-[#dcd2bf] bg-white px-3 text-[13px] font-medium text-[#181818] focus:border-[#181818] focus:outline-none"
            >
              <option value="recommended">Recommended</option>
              <option value="closing_soon">Closing soon</option>
              <option value="recently_added">Recently added</option>
              <option value="highest_prize">Highest prize pool</option>
              <option value="most_popular">Most popular</option>
            </select>
          </div>

          {/* Quick filter pill strip */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setMode(mode === 'online' ? 'all' : 'online')}
              className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${
                mode === 'online' ? 'border-[#181818] bg-[#181818] text-white' : 'border-[#dcd2bf] bg-white text-[#3d3a34] hover:border-[#181818]'
              }`}
            >
              Online
            </button>
            <button
              type="button"
              onClick={() => setDeadlineFilter(deadlineFilter === '7d' ? 'all' : '7d')}
              className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${
                deadlineFilter === '7d' ? 'border-[#181818] bg-[#181818] text-white' : 'border-[#dcd2bf] bg-white text-[#3d3a34] hover:border-[#181818]'
              }`}
            >
              Closing This Week
            </button>
            <span className="inline-flex items-center rounded-lg border border-[#15803D] bg-[#f0fdf4] px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider text-[#15803D]">
              ₹0 Free Only
            </span>
            <button
              type="button"
              onClick={() => setBeginnerOnly((b) => !b)}
              className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${
                beginnerOnly ? 'border-[#181818] bg-[#181818] text-white' : 'border-[#dcd2bf] bg-white text-[#3d3a34] hover:border-[#181818]'
              }`}
            >
              Beginner-Friendly
            </button>
          </div>

          {/* Count + active filter chip */}
          <div className="mt-4 mb-3 flex flex-wrap items-center gap-2 text-[13px] text-[#5e594f]">
            <span>
              <strong className="font-bold text-[#181818] tabular-nums">{filtered.length}</strong> free hackathons
            </span>
            {mode !== 'all' && (
              <button
                type="button"
                onClick={() => setMode('all')}
                className="inline-flex items-center gap-1 rounded-full border border-[#d6ccb7] bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize cursor-pointer"
              >
                {mode} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            {themeChip && (
              <button
                type="button"
                onClick={() => setThemeChip('')}
                className="inline-flex items-center gap-1 rounded-full border border-[#d6ccb7] bg-[#fff7cc] px-2.5 py-0.5 text-[11px] font-medium uppercase cursor-pointer"
              >
                {themeChip} <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[#e4dccb] bg-white p-12 text-center">
              <p className="font-display text-[22px] font-bold uppercase">No matching hackathons</p>
              <button type="button" onClick={resetAll} className="rail-btn-primary mt-4 h-10 px-5 text-[12px] uppercase cursor-pointer">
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

              {/* Clean progress bar + SHOW 24 MORE CTA */}
              {visible < filtered.length && (
                <div className="mt-10 flex flex-col items-center gap-3">
                  <p className="text-[12px] text-[#6f6a60] tabular-nums">
                    Showing <strong className="text-[#181818]">{Math.min(visible, filtered.length)}</strong> of{' '}
                    <strong className="text-[#181818]">{filtered.length}</strong>
                  </p>
                  <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#e4dccb]">
                    <div className="h-full rounded-full bg-[#C93B2B]" style={{ width: `${progressPct}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setVisible((v) => v + 24)}
                    className="rail-btn-ghost h-10 px-6 text-[13px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Show 24 More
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
