import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CalendarView } from './components/CalendarView';
import { CitiesView } from './components/CitiesView';
import { FilterSidebar, type FilterValues } from './components/FilterSidebar';
import { FlagshipView } from './components/FlagshipView';
import { Header } from './components/Header';
import { OpportunityCard } from './components/OpportunityCard';
import { OpportunityDrawer } from './components/OpportunityDrawer';
import { SubmitModal } from './components/SubmitModal';
import { SyncLogView } from './components/SyncLogView';
import flagshipData from './data/flagship-portals.json';
import { formatPrizePoolInr } from './lib/calendar';
import {
  CATEGORY_META,
  formatSyncTimestamp,
  isClosingSoon,
} from './lib/format';
import {
  loadAppliedIds,
  loadReportedIds,
  loadSavedIds,
  loadTheme,
  saveAppliedIds,
  saveReportedIds,
  saveSavedIds,
  saveTheme,
} from './lib/storage';
import type {
  ActiveView,
  FlagshipPortal,
  Opportunity,
  OpportunityCategory,
  SortOption,
  SourcePlatform,
  SyncMeta,
} from './types';

const INITIAL_FILTERS: FilterValues = {
  mode: 'all',
  sources: [],
  locationFilter: '',
  closingSoonOnly: false,
  rewardOnly: false,
};

const CATEGORY_TABS: { id: OpportunityCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'internship', label: 'Internships' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'competition', label: 'Competitions' },
  { id: 'fellowship', label: 'Fellowships' },
];

const THEME_CHIPS: { label: string; query: string }[] = [
  { label: 'AI / ML', query: 'ai' },
  { label: 'Web Dev', query: 'web' },
  { label: 'Data Science', query: 'data' },
  { label: 'DSA & Coding', query: 'coding' },
  { label: 'Cybersecurity', query: 'cyber' },
  { label: 'FinTech', query: 'fintech' },
  { label: 'Design / UI', query: 'design' },
  { label: 'Web3', query: 'web3' },
  { label: 'Marketing', query: 'marketing' },
];

const PAGE_SIZE = 24;

function readInitialUrlState() {
  try {
    const p = new URLSearchParams(window.location.search);
    const v = p.get('view') as ActiveView | null;
    const validViews: ActiveView[] = ['discover', 'cities', 'calendar', 'flagship', 'sync', 'saved'];
    const cat = p.get('cat') as OpportunityCategory | 'all' | null;
    const validCats = ['all', 'hackathon', 'internship', 'quiz', 'competition', 'fellowship'];
    const mode = p.get('mode') as FilterValues['mode'] | null;
    const validModes = ['all', 'online', 'offline', 'hybrid'];
    return {
      view: v && validViews.includes(v) ? v : 'discover',
      cat: cat && validCats.includes(cat) ? cat : 'all',
      mode: mode && validModes.includes(mode) ? mode : 'all',
      city: p.get('city') || '',
      q: p.get('q') || '',
    };
  } catch {
    return { view: 'discover' as ActiveView, cat: 'all' as OpportunityCategory | 'all', mode: 'all' as FilterValues['mode'], city: '', q: '' };
  }
}

export default function App() {
  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [meta, setMeta] = useState<SyncMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>(initialUrl.view);
  const [category, setCategory] = useState<OpportunityCategory | 'all'>(initialUrl.cat);
  const [query, setQuery] = useState(initialUrl.q);
  const [sortBy, setSortBy] = useState<SortOption>('closing_soon');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState<FilterValues>({
    ...INITIAL_FILTERS,
    mode: initialUrl.mode,
    locationFilter: initialUrl.city,
  });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadSavedIds());
  const [appliedIds, setAppliedIds] = useState<Set<string>>(() => loadAppliedIds());
  const [reportedIds, setReportedIds] = useState<Set<string>>(() => loadReportedIds());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const flagships = flagshipData as FlagshipPortal[];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  // Shareable URL deep-link sync (no page reload!)
  useEffect(() => {
    try {
      const p = new URLSearchParams();
      if (activeView !== 'discover') p.set('view', activeView);
      if (category !== 'all') p.set('cat', category);
      if (filters.mode !== 'all') p.set('mode', filters.mode);
      if (filters.locationFilter) p.set('city', filters.locationFilter);
      if (query.trim()) p.set('q', query.trim());
      const qs = p.toString();
      const target = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, '', target);
    } catch {
      // Ignore in restricted history contexts
    }
  }, [activeView, category, filters.mode, filters.locationFilter, query]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const pruneAndVerify = useCallback((list: Opportunity[]): { clean: Opportunity[]; prunedNow: number } => {
    const nowMs = Date.now();
    let prunedNow = 0;
    const clean = list.filter((o) => {
      if (o.entryFee !== 0) return false;
      if (o.deadlineIso) {
        const t = new Date(o.deadlineIso).getTime();
        if (!Number.isNaN(t) && t < nowMs - 2 * 3600 * 1000) {
          prunedNow++;
          return false;
        }
      }
      return true;
    });
    return { clean, prunedNow };
  }, []);

  const fetchSnapshot = useCallback(
    async (isReload = false) => {
      if (isReload) setReloading(true);
      else setLoading(true);
      setLoadError(null);
      try {
        const bust = isReload ? `?t=${Date.now()}` : '';
        let oppsJson: Opportunity[] | null = null;
        let metaJson: SyncMeta | null = null;

        try {
          const liveRes = await fetch(`/api/opportunities${bust}`, {
            signal: AbortSignal.timeout(8000),
          });
          if (liveRes.ok && (liveRes.headers.get('content-type') || '').includes('application/json')) {
            const payload = (await liveRes.json()) as {
              opportunities?: Opportunity[];
              meta?: SyncMeta;
            };
            if (Array.isArray(payload.opportunities) && payload.opportunities.length > 0 && payload.meta) {
              oppsJson = payload.opportunities;
              metaJson = payload.meta;
            }
          }
        } catch {
          // Static fallback
        }

        if (!oppsJson || !metaJson) {
          const [oppsRes, metaRes] = await Promise.all([
            fetch(`/data/opportunities.json${bust}`),
            fetch(`/data/sync-meta.json${bust}`),
          ]);
          if (!oppsRes.ok || !metaRes.ok) {
            throw new Error('Could not load the latest synced opportunity snapshot.');
          }
          [oppsJson, metaJson] = (await Promise.all([
            oppsRes.json(),
            metaRes.json(),
          ])) as [Opportunity[], SyncMeta];
        }

        const { clean, prunedNow } = pruneAndVerify(oppsJson);
        setOpportunities(clean);
        setMeta({
          ...metaJson,
          totalFreeOpportunities: clean.length,
          prunedExpiredCount: (metaJson.prunedExpiredCount || 0) + prunedNow,
        });
        if (isReload) {
          showToast(`Synced ${clean.length} active ₹0 listings (${prunedNow} closed hidden).`);
        }
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load opportunities right now.'
        );
      } finally {
        setLoading(false);
        setReloading(false);
      }
    },
    [pruneAndVerify, showToast]
  );

  useEffect(() => {
    void fetchSnapshot(false);
  }, [fetchSnapshot]);

  // "/" shortcut focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === '/' && !typing && activeView === 'discover' && !selectedOpp && !submitOpen) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeView, selectedOpp, submitOpen]);

  const toggleSave = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          showToast('Removed from saved');
        } else {
          next.add(id);
          showToast('Saved for later');
        }
        saveSavedIds(next);
        return next;
      });
    },
    [showToast]
  );

  const toggleApplied = useCallback(
    (id: string) => {
      setAppliedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          showToast('Unmarked as applied');
        } else {
          next.add(id);
          showToast('Marked as applied');
        }
        saveAppliedIds(next);
        return next;
      });
    },
    [showToast]
  );

  const reportPaid = useCallback(
    (id: string) => {
      setReportedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        saveReportedIds(next);
        return next;
      });
      showToast('Flagged locally for review');
    },
    [showToast]
  );

  const availableLocations = useMemo(() => {
    const locs = new Set<string>();
    for (const o of opportunities) {
      if (o.mode === 'online') continue;
      if (o.city && o.city.length > 1) locs.add(o.city);
      else if (o.state && o.state.length > 1) locs.add(o.state);
    }
    return [...locs].sort((a, b) => a.localeCompare(b));
  }, [opportunities]);

  const availableSources = useMemo(() => {
    const map = new Map<SourcePlatform, number>();
    for (const o of opportunities) {
      map.set(o.source, (map.get(o.source) || 0) + 1);
    }
    return [...map.entries()]
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [opportunities]);

  const categoryCounts = useMemo(() => {
    const counts: Record<OpportunityCategory | 'all', number> = {
      all: opportunities.length,
      hackathon: 0,
      internship: 0,
      quiz: 0,
      competition: 0,
      fellowship: 0,
    };
    for (const o of opportunities) {
      counts[o.category] = (counts[o.category] || 0) + 1;
    }
    return counts;
  }, [opportunities]);

  // Real calculated open prize pool (excluding unrealistic outliers > ₹5 Cr)
  const totalOpenPrizePool = useMemo(() => {
    return opportunities.reduce((sum, o) => {
      if (o.rewardKind === 'prize' && o.rewardValueNumeric > 0 && o.rewardValueNumeric < 50000000) {
        return sum + o.rewardValueNumeric;
      }
      return sum;
    }, 0);
  }, [opportunities]);

  const activeFilterCount =
    (filters.mode !== 'all' ? 1 : 0) +
    filters.sources.length +
    (filters.locationFilter ? 1 : 0) +
    (filters.closingSoonOnly ? 1 : 0) +
    (filters.rewardOnly ? 1 : 0);

  const filteredOpps = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = opportunities.filter((o) => {
      if (activeView === 'saved' && !savedIds.has(o.id)) return false;
      if (activeView === 'discover' && category !== 'all' && o.category !== category) return false;
      if (activeView === 'discover') {
        if (filters.mode !== 'all' && o.mode !== filters.mode) return false;
        if (filters.sources.length > 0 && !filters.sources.includes(o.source)) return false;
        if (filters.locationFilter) {
          const target = filters.locationFilter.toLowerCase();
          const altTarget = target === 'bangalore' ? 'bengaluru' : target === 'bengaluru' ? 'bangalore' : target;
          const matchCity = o.city?.toLowerCase() === target || o.city?.toLowerCase() === altTarget;
          const matchState = o.state?.toLowerCase() === target;
          const matchLoc = o.location.toLowerCase().includes(target) || o.location.toLowerCase().includes(altTarget);
          if (!matchCity && !matchState && !matchLoc) return false;
        }
        if (filters.closingSoonOnly && !isClosingSoon(o)) return false;
        if (filters.rewardOnly && !(o.rewardValueNumeric > 0)) return false;
      }
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.organizer.toLowerCase().includes(q) ||
        o.location.toLowerCase().includes(q) ||
        o.source.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.tags.some((t) => t.toLowerCase().includes(q)) ||
        o.eligibility.some((e) => e.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'popular') return (b.participantsCount || 0) - (a.participantsCount || 0);
      if (sortBy === 'reward') return (b.rewardValueNumeric || 0) - (a.rewardValueNumeric || 0);
      if (sortBy === 'newest') {
        return new Date(b.syncedAtIso).getTime() - new Date(a.syncedAtIso).getTime();
      }
      const nowMs = Date.now();
      const ta = a.deadlineIso ? new Date(a.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      const tb = b.deadlineIso ? new Date(b.deadlineIso).getTime() : Number.POSITIVE_INFINITY;
      const va = !Number.isNaN(ta) && ta >= nowMs - 2 * 3600 * 1000 ? ta : Number.POSITIVE_INFINITY;
      const vb = !Number.isNaN(tb) && tb >= nowMs - 2 * 3600 * 1000 ? tb : Number.POSITIVE_INFINITY;
      if (va !== vb) return va - vb;
      return (b.participantsCount || 0) - (a.participantsCount || 0);
    });

    return sorted;
  }, [opportunities, activeView, savedIds, category, filters, query, sortBy]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeView, category, filters, query, sortBy]);

  const visibleOpps = filteredOpps.slice(0, visibleCount);
  const lastSyncedShort = meta ? formatSyncTimestamp(meta.lastSyncedIso) : null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header
        activeView={activeView}
        onChangeView={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0 });
        }}
        savedCount={savedIds.size}
        totalFreeCount={opportunities.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSubmit={() => setSubmitOpen(true)}
      />

      <main id="main-content" className="flex-1">
        {loading ? (
          <div className="page-container py-10" aria-busy="true">
            <div className="h-8 w-80 rounded-md bg-[var(--surface-muted)]" />
            <div className="mt-3 h-4 w-96 max-w-full rounded bg-[var(--surface-muted)]" />
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-52 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                />
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div className="page-container py-24 text-center">
            <h1 className="text-[20px] font-semibold text-[var(--ink)]">
              Could not load opportunities
            </h1>
            <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchSnapshot(true)}
              className="ui-transition ui-press mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : activeView === 'cities' ? (
          <CitiesView
            opportunities={opportunities}
            onSelectCity={(city) => {
              setFilters({ ...INITIAL_FILTERS, locationFilter: city });
              setCategory('all');
              setActiveView('discover');
              window.scrollTo({ top: 0 });
            }}
            onSelectOnline={() => {
              setFilters({ ...INITIAL_FILTERS, mode: 'online' });
              setCategory('all');
              setActiveView('discover');
              window.scrollTo({ top: 0 });
            }}
          />
        ) : activeView === 'calendar' ? (
          <CalendarView opportunities={opportunities} onOpenDetail={setSelectedOpp} />
        ) : activeView === 'flagship' ? (
          <FlagshipView portals={flagships} />
        ) : activeView === 'sync' && meta ? (
          <SyncLogView
            meta={meta}
            onReloadSnapshot={() => void fetchSnapshot(true)}
            reloading={reloading}
          />
        ) : activeView === 'saved' ? (
          <section className="page-container py-10">
            <div className="border-b border-[var(--border)] pb-6">
              <h1 className="text-[28px] font-bold tracking-tight text-[var(--ink)] sm:text-[32px]">
                Saved
              </h1>
              <p className="mt-1.5 text-[14px] text-[var(--ink-secondary)]">
                Bookmarked locally in your browser to track deadlines and applications.
              </p>
            </div>

            {filteredOpps.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center">
                <Bookmark className="mx-auto h-6 w-6 text-[var(--ink-tertiary)]" aria-hidden="true" />
                <h2 className="mt-3 text-[15px] font-semibold text-[var(--ink)]">
                  No saved opportunities yet
                </h2>
                <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                  Bookmark any listing to keep it here for later.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView('discover')}
                  className="ui-transition ui-press mt-5 inline-flex h-9 items-center rounded-lg bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Browse opportunities
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredOpps.map((opp) => (
                  <OpportunityCard
                    key={opp.id}
                    opportunity={opp}
                    viewMode="grid"
                    saved={savedIds.has(opp.id)}
                    applied={appliedIds.has(opp.id)}
                    onToggleSave={toggleSave}
                    onOpenDetail={setSelectedOpp}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="page-container pt-8 pb-16 sm:pt-10">
            {/* Compact, calm editorial header */}
            <div className="border-b border-[var(--border)] pb-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <h1 className="text-[28px] font-bold leading-[1.15] tracking-tight text-[var(--ink)] sm:text-[36px]">
                    Free hackathons, internships, quizzes &amp; competitions in India.
                  </h1>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                    Online and in-person opportunities gathered daily from Unstop, Devfolio, Devpost, Internshala, HackerEarth, CodeChef, Codeforces, LeetCode, and official portals — strictly ₹0 entry fee, closed registrations removed automatically.
                  </p>
                </div>

                {meta && lastSyncedShort && (
                  <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-tertiary)] lg:justify-end">
                    <span className="tabular-nums">
                      <span className="font-semibold text-[var(--ink)]">
                        {meta.totalFreeOpportunities}
                      </span>{' '}
                      open free
                    </span>
                    {totalOpenPrizePool > 0 && (
                      <>
                        <span className="hidden sm:inline" aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          <span className="font-semibold text-[var(--ink)]">
                            {formatPrizePoolInr(totalOpenPrizePool)}+
                          </span>{' '}
                          stated prizes
                        </span>
                      </>
                    )}
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      <span className="font-semibold text-[var(--ink)]">
                        {meta.totalPaidFilteredOut}
                      </span>{' '}
                      paid blocked
                    </span>
                    <span className="hidden sm:inline" aria-hidden="true">·</span>
                    <span className="w-full sm:w-auto">Synced {lastSyncedShort}</span>
                  </div>
                )}
              </div>

              {/* Category pills + Search */}
              <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Opportunity categories"
                >
                  {CATEGORY_TABS.map((tab) => {
                    const active = category === tab.id;
                    const count = categoryCounts[tab.id];
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategory(tab.id)}
                        className={`ui-transition ui-press inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] cursor-pointer ${
                          active
                            ? 'bg-[var(--ink)] font-semibold text-[var(--bg)]'
                            : 'bg-[var(--surface-muted)] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`tabular-nums text-[12px] ${
                            active ? 'opacity-75' : 'text-[var(--ink-tertiary)]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex w-full items-center gap-2 lg:w-auto">
                  <div className="relative flex-1 lg:w-[280px]">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search role, city, topic… (/)"
                      aria-label="Search opportunities"
                      className="ui-transition h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-8 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] hover:border-[var(--border-strong)] focus:border-[var(--accent)]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ink-tertiary)] hover:text-[var(--ink)] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="ui-transition ui-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--ink)] lg:hidden cursor-pointer"
                    aria-label="Open filters"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="tabular-nums text-[12px] font-semibold text-[var(--accent)]">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Popular theme chips — subtle quick filter row */}
              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scroll">
                <span className="mr-1 shrink-0 text-[12px] text-[var(--ink-tertiary)]">
                  Topics:
                </span>
                {THEME_CHIPS.map((chip) => {
                  const active = query.trim().toLowerCase() === chip.query;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setQuery(active ? '' : chip.query)}
                      className={`ui-transition shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sidebar + Directory Feed */}
            <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
              <FilterSidebar
                filters={filters}
                onChange={setFilters}
                onReset={() => setFilters(INITIAL_FILTERS)}
                availableLocations={availableLocations}
                availableSources={availableSources}
                paidFilteredOut={meta?.totalPaidFilteredOut ?? 0}
                activeCount={activeFilterCount}
              />

              {mobileFiltersOpen && (
                <FilterSidebar
                  filters={filters}
                  onChange={setFilters}
                  onReset={() => setFilters(INITIAL_FILTERS)}
                  availableLocations={availableLocations}
                  availableSources={availableSources}
                  paidFilteredOut={meta?.totalPaidFilteredOut ?? 0}
                  activeCount={activeFilterCount}
                  mobileOpen
                  onCloseMobile={() => setMobileFiltersOpen(false)}
                />
              )}

              <div className="min-w-0 flex-1">
                {/* Result Toolbar */}
                <div className="mb-4 flex items-center justify-between gap-3">
                  <p
                    className="text-[13px] text-[var(--ink-secondary)]"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    <span className="tabular-nums font-semibold text-[var(--ink)]">
                      {filteredOpps.length}
                    </span>{' '}
                    free {category === 'all' ? 'opportunities' : CATEGORY_META[category].plural.toLowerCase()}
                    {filters.locationFilter && (
                      <span> in <strong className="text-[var(--ink)]">{filters.locationFilter === 'Bangalore' ? 'Bengaluru' : filters.locationFilter}</strong></span>
                    )}
                  </p>

                  <div className="flex items-center gap-2">
                    <label htmlFor="sort-select" className="sr-only">
                      Sort opportunities
                    </label>
                    <select
                      id="sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="ui-transition h-8 rounded-lg bg-[var(--surface-muted)] px-2.5 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer"
                    >
                      <option value="closing_soon">Closing soon</option>
                      <option value="popular">Most popular</option>
                      <option value="reward">Highest reward</option>
                      <option value="newest">Recently synced</option>
                    </select>

                    <div
                      className="inline-flex h-8 items-center rounded-lg bg-[var(--surface-muted)] p-0.5"
                      role="group"
                      aria-label="View layout"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        className={`ui-transition flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                          viewMode === 'grid'
                            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--card-shadow)]'
                            : 'text-[var(--ink-tertiary)] hover:text-[var(--ink)]'
                        }`}
                        aria-label="Grid view"
                        aria-pressed={viewMode === 'grid'}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`ui-transition flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                          viewMode === 'list'
                            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--card-shadow)]'
                            : 'text-[var(--ink-tertiary)] hover:text-[var(--ink)]'
                        }`}
                        aria-label="List view"
                        aria-pressed={viewMode === 'list'}
                      >
                        <List className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {filteredOpps.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center">
                    <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                      No matching free opportunities
                    </h2>
                    <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                      Clear a filter or try a broader search term.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setCategory('all');
                        setFilters(INITIAL_FILTERS);
                      }}
                      className="ui-transition ui-press mt-4 inline-flex h-9 items-center rounded-lg bg-[var(--accent)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div
                      className={
                        viewMode === 'grid'
                          ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
                          : 'flex flex-col gap-2.5'
                      }
                    >
                      {visibleOpps.map((opp) => (
                        <OpportunityCard
                          key={opp.id}
                          opportunity={opp}
                          viewMode={viewMode}
                          saved={savedIds.has(opp.id)}
                          applied={appliedIds.has(opp.id)}
                          onToggleSave={toggleSave}
                          onOpenDetail={setSelectedOpp}
                        />
                      ))}
                    </div>

                    {visibleCount < filteredOpps.length && (
                      <div className="mt-8 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                          className="ui-transition ui-press inline-flex h-9 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          Load more ({filteredOpps.length - visibleCount} remaining)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="page-container flex flex-col gap-3 py-6 text-[12px] text-[var(--ink-tertiary)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong className="font-semibold text-[var(--ink-secondary)]">ZeroFee India</strong> — Verified ₹0-entry opportunities from Unstop, Devfolio, Devpost, Internshala, HackerEarth, CodeChef, Codeforces, LeetCode &amp; official portals.
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveView('cities');
                window.scrollTo({ top: 0 });
              }}
              className="ui-transition font-medium hover:text-[var(--ink)] cursor-pointer"
            >
              Cities
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('calendar');
                window.scrollTo({ top: 0 });
              }}
              className="ui-transition font-medium hover:text-[var(--ink)] cursor-pointer"
            >
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setSubmitOpen(true)}
              className="ui-transition font-medium hover:text-[var(--ink)] cursor-pointer"
            >
              Submit event
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('sync');
                window.scrollTo({ top: 0 });
              }}
              className="ui-transition font-medium hover:text-[var(--ink)] cursor-pointer"
            >
              Daily Sync
            </button>
          </div>
        </div>
      </footer>

      <OpportunityDrawer
        opportunity={selectedOpp}
        onClose={() => setSelectedOpp(null)}
        saved={selectedOpp ? savedIds.has(selectedOpp.id) : false}
        applied={selectedOpp ? appliedIds.has(selectedOpp.id) : false}
        reported={selectedOpp ? reportedIds.has(selectedOpp.id) : false}
        onToggleSave={toggleSave}
        onToggleApplied={toggleApplied}
        onReportPaid={reportPaid}
      />

      <SubmitModal open={submitOpen} onClose={() => setSubmitOpen(false)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-overlay-in fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-[13px] font-medium text-[var(--ink)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
