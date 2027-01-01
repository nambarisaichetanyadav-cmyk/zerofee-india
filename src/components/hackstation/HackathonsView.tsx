import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, LocateFixed, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { isClosingWithinDays } from '../../lib/destinations';
import { haversineKm, requestBrowserLocation, resolveCityCoords } from '../../lib/geo';
import type { Destination } from '../../types/hackstation';
import { TicketCard } from './TicketCard';
import { ChooMascot } from './ChooMascot';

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
  const [locating, setLocating] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [nearPoint, setNearPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [deadlineFilter, setDeadlineFilter] = useState<'all' | '7d' | '30d'>('all');
  const [themeChip, setThemeChip] = useState('');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [prizeOnly, setPrizeOnly] = useState(false);
  const [soloFilter, setSoloFilter] = useState<'all' | 'individual' | 'team'>('all');
  const [moreOpen, setMoreOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('recommended');
  const [showFilters, setShowFilters] = useState(false);
  const [visible, setVisible] = useState(16);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setQuery(initialTag); }, [initialTag]);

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

  const allHackathons = useMemo(() => destinations.filter((d) => d.isHackathon && d.isFree && d.isOpen), [destinations]);

  const cities = useMemo(() => {
    const s = new Set<string>();
    for (const d of allHackathons) if (d.city && d.city.length > 1) s.add(d.city);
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
      if (location) {
        const needle = location.toLowerCase();
        const hay = (d.city || d.location).toLowerCase();
        if (hay.includes(needle)) {
          // exact/substring city match
        } else if (nearPoint && d.mode !== 'online') {
          const dc = resolveCityCoords(d.city) || resolveCityCoords(d.location);
          if (!dc || haversineKm(nearPoint.lat, nearPoint.lon, dc[0], dc[1]) > 250) return false;
        } else {
          return false;
        }
      }
      if (deadlineFilter === '7d' && !isClosingWithinDays(d, 7)) return false;
      if (deadlineFilter === '30d' && !isClosingWithinDays(d, 30)) return false;
      if (beginnerOnly && !d.isBeginnerFriendly) return false;
      if (prizeOnly && d.prizeNumeric <= 0) return false;
      if (soloFilter === 'individual' && !d.isIndividualAllowed) return false;
      if (soloFilter === 'team' && d.teamSizeLabel.toLowerCase() === 'individual') return false;
      if (themeChip && !`${d.title} ${d.tags.join(' ')} ${d.description}`.toLowerCase().includes(themeChip)) return false;
      if (!q) return true;
      return `${d.title} ${d.organizer} ${d.location} ${d.tags.join(' ')} ${d.description}`.toLowerCase().includes(q);
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'recently_added') return new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime();
      if (sortBy === 'highest_prize') return b.prizeNumeric - a.prizeNumeric;
      if (sortBy === 'most_popular') return b.participantsCount - a.participantsCount;
      const da = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      const db = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return b.participantsCount - a.participantsCount;
    });
    return sorted;
  }, [allHackathons, mode, location, nearPoint, deadlineFilter, beginnerOnly, prizeOnly, soloFilter, themeChip, query, sortBy]);

  function resetAll() {
    setQuery(''); setMode('all'); setLocation(''); setNearPoint(null); setGeoMsg(null); setDeadlineFilter('all');
    setThemeChip(''); setBeginnerOnly(false); setPrizeOnly(false); setSoloFilter('all');
  }

  async function handleNearMe() {
    setLocating(true);
    setGeoMsg(null);
    try {
      const pt = await requestBrowserLocation();
      setLocation(pt.label);
      setNearPoint({ lat: pt.lat, lon: pt.lon });
      setMode('all');
    } catch (err) {
      setGeoMsg(err instanceof Error ? err.message : 'Could not detect location.');
    } finally {
      setLocating(false);
    }
  }

  const progressPct = filtered.length > 0 ? Math.min(100, Math.round((Math.min(visible, filtered.length) / filtered.length) * 100)) : 0;

  return (
    <div className="station-container bg-[#0a0a0a] py-8 text-white">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className={`${showFilters ? 'block' : 'hidden'} w-full rounded-xl border border-[#2a2a2a] bg-[#141414] p-4 lg:sticky lg:top-20 lg:block lg:w-[258px] lg:shrink-0`}>
          <div className="flex items-center justify-between border-b border-[#242424] pb-2.5">
            <h2 className="font-display text-[17px] font-bold uppercase tracking-wide text-[#FFD400]">Filters</h2>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button type="button" onClick={resetAll} className="text-[11px] font-semibold text-[#FFD400] hover:underline cursor-pointer">
                  Clear all ({activeFilterCount})
                </button>
              )}
              <button type="button" onClick={() => setShowFilters(false)} className="text-white lg:hidden cursor-pointer" aria-label="Close filters">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-5 text-[12px]">
            <div>
              <label htmlFor="hk-city" className="mb-1.5 block text-[12px] font-semibold text-white">Location</label>
              <input
                id="hk-city"
                list="hk-city-list"
                value={location}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocation(val);
                  const c = resolveCityCoords(val);
                  setNearPoint(c ? { lat: c[0], lon: c[1] } : null);
                }}
                placeholder="Type a city…"
                className="h-9 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[12px] text-white placeholder:text-[#737373] focus:border-[#FFD400] focus:outline-none"
              />
              <datalist id="hk-city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleNearMe}
                  disabled={locating}
                  className="inline-flex items-center gap-1 whitespace-nowrap text-left text-[11px] font-semibold text-[#FFD400] hover:underline disabled:opacity-60 cursor-pointer"
                >
                  {locating ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <LocateFixed className="h-3 w-3" aria-hidden="true" />}
                  {locating ? 'Locating…' : 'Near me (GPS)'}
                </button>
                <button type="button" onClick={() => setMode('offline')} className="inline-flex items-center gap-1 whitespace-nowrap text-left text-[11px] font-medium text-[#a3a3a3] hover:text-[#FFD400] cursor-pointer">
                  <MapPin className="h-3 w-3" aria-hidden="true" /> In-person
                </button>
              </div>
              {geoMsg && <p className="mt-1.5 text-[11px] text-[#FFD400]">{geoMsg}</p>}
            </div>

            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-white">Online or in person</p>
              <div className="flex flex-wrap gap-1.5">
                {(['online', 'offline', 'hybrid'] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMode(mode === m ? 'all' : m)} className={`rounded-lg border px-2.5 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${mode === m ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400]'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-white">Registration deadline</p>
              <div className="flex flex-wrap gap-1.5">
                {([['all', 'Any time'], ['7d', 'This week'], ['30d', 'This month']] as const).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => setDeadlineFilter(id)} className={`rounded-lg border px-2.5 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${deadlineFilter === id ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400]'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[12px] font-semibold text-white">Technology &amp; theme</p>
              <div className="flex flex-wrap gap-1.5">
                {THEME_CHIPS.map((t) => (
                  <button key={t.value} type="button" onClick={() => setThemeChip(themeChip === t.value ? '' : t.value)} className={`rounded-md border px-2 py-1 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors ${themeChip === t.value ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400]'}`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#242424] pt-3">
              <button type="button" onClick={() => setMoreOpen((o) => !o)} className="flex w-full items-center justify-between text-[12px] font-semibold text-white cursor-pointer">
                <span>More filters</span>
                {moreOpen ? <ChevronUp className="h-4 w-4 text-[#FFD400]" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 text-[#FFD400]" aria-hidden="true" />}
              </button>
              {moreOpen && (
                <div className="mt-3 space-y-2.5">
                  <div>
                    <label htmlFor="hk-team" className="mb-1 block text-[11px] font-semibold text-[#a3a3a3]">Participation</label>
                    <select id="hk-team" value={soloFilter} onChange={(e) => setSoloFilter(e.target.value as 'all' | 'individual' | 'team')} className="h-9 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-[12px] text-white">
                      <option value="all">Solo or team</option>
                      <option value="individual">Solo friendly</option>
                      <option value="team">Team required</option>
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#d4d4d4]">
                    <input type="checkbox" checked={beginnerOnly} onChange={(e) => setBeginnerOnly(e.target.checked)} className="h-4 w-4 accent-[#FFD400]" /> Beginner-friendly
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-medium text-[#d4d4d4]">
                    <input type="checkbox" checked={prizeOnly} onChange={(e) => setPrizeOnly(e.target.checked)} className="h-4 w-4 accent-[#FFD400]" /> Has cash prize pool
                  </label>
                </div>
              )}
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex min-w-[220px] flex-1 items-center rounded-xl border border-[#303030] bg-[#141414] px-3 focus-within:border-[#FFD400]">
              <Search className="h-4 w-4 shrink-0 text-[#FFD400]" aria-hidden="true" />
              <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, technology, organizer or city…" aria-label="Search hackathons" className="h-10 w-full bg-transparent px-2.5 text-[13px] text-white placeholder:text-[#737373] focus:outline-none" />
              <kbd className="hidden rounded border border-[#333] bg-[#1c1c1c] px-1.5 py-0.5 font-mono-num text-[10px] text-[#a3a3a3] sm:inline-block">/</kbd>
            </div>
            <button type="button" onClick={() => setShowFilters((s) => !s)} className="rail-btn-ghost h-10 gap-1.5 px-3 text-[12px] uppercase lg:hidden cursor-pointer">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Filters
            </button>
            <select aria-label="Sort hackathons" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className="h-10 rounded-xl border border-[#303030] bg-[#141414] px-3 text-[13px] font-medium text-white focus:border-[#FFD400] focus:outline-none">
              <option value="recommended">Recommended</option>
              <option value="closing_soon">Closing soon</option>
              <option value="recently_added">Recently added</option>
              <option value="highest_prize">Highest prize pool</option>
              <option value="most_popular">Most popular</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setMode(mode === 'online' ? 'all' : 'online')} className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${mode === 'online' ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#303030] bg-[#141414] text-[#d4d4d4] hover:border-[#FFD400]'}`}>Online</button>
            <button type="button" onClick={() => setDeadlineFilter(deadlineFilter === '7d' ? 'all' : '7d')} className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${deadlineFilter === '7d' ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#303030] bg-[#141414] text-[#d4d4d4] hover:border-[#FFD400]'}`}>Closing This Week</button>
            <span className="inline-flex items-center rounded-lg border border-[#FFD400] bg-[#FFD400]/10 px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider text-[#FFD400]">₹0 Free Only</span>
            <button type="button" onClick={() => setBeginnerOnly((b) => !b)} className={`rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer ${beginnerOnly ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#303030] bg-[#141414] text-[#d4d4d4] hover:border-[#FFD400]'}`}>Beginner-Friendly</button>
          </div>

          <div className="mt-4 mb-3 flex flex-wrap items-center gap-2 text-[13px] text-[#a3a3a3]">
            <span><strong className="font-bold text-white tabular-nums">{filtered.length}</strong> free hackathons</span>
            {mode !== 'all' && <button type="button" onClick={() => setMode('all')} className="inline-flex items-center gap-1 rounded-full border border-[#333] bg-[#1a1a1a] px-2.5 py-0.5 text-[11px] text-white capitalize cursor-pointer">{mode} <X className="h-3 w-3" aria-hidden="true" /></button>}
            {themeChip && <button type="button" onClick={() => setThemeChip('')} className="inline-flex items-center gap-1 rounded-full border border-[#FFD400] bg-[#FFD400]/15 px-2.5 py-0.5 text-[11px] text-[#FFD400] uppercase cursor-pointer">{themeChip} <X className="h-3 w-3" aria-hidden="true" /></button>}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-12 text-center">
              <ChooMascot size={72} mood="sleepy" className="mx-auto mb-3" />
              <p className="font-display text-[22px] font-bold uppercase text-white">No trains on this track yet</p>
              <p className="mt-1 text-[13px] text-[#a3a3a3]">Try loosening a filter — Choo is keeping watch for new ₹0 departures.</p>
              <button type="button" onClick={resetAll} className="rail-btn-primary mt-4 h-10 px-5 text-[12px] uppercase cursor-pointer">Reset filters</button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3.5">
                {filtered.slice(0, visible).map((d, idx) => (
                  <TicketCard key={d.id} destination={d} priority={idx < 3} saved={savedIds.has(d.id)} registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
                ))}
              </div>
              {visible < filtered.length && (
                <div className="mt-10 flex flex-col items-center gap-3">
                  <p className="text-[12px] text-[#a3a3a3] tabular-nums">Showing <strong className="text-white">{Math.min(visible, filtered.length)}</strong> of <strong className="text-white">{filtered.length}</strong></p>
                  <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#262626]">
                    <div className="h-full rounded-full bg-[#FFD400]" style={{ width: `${progressPct}%` }} />
                  </div>
                  <button type="button" onClick={() => setVisible((v) => v + 16)} className="rail-btn-ghost h-10 px-6 text-[13px] font-bold uppercase tracking-wider cursor-pointer">Show 16 More</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
