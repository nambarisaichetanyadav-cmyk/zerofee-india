import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import type { OpportunityMode, SourcePlatform } from '../types';

export interface FilterValues {
  mode: OpportunityMode | 'all';
  sources: SourcePlatform[];
  locationFilter: string;
  closingSoonOnly: boolean;
  rewardOnly: boolean;
}

interface FilterSidebarProps {
  filters: FilterValues;
  onChange: (next: FilterValues) => void;
  onReset: () => void;
  availableLocations: string[];
  availableSources: { source: SourcePlatform; count: number }[];
  paidFilteredOut: number;
  activeCount: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const MODES: { id: OpportunityMode | 'all'; label: string }[] = [
  { id: 'all', label: 'All modes' },
  { id: 'online', label: 'Online' },
  { id: 'offline', label: 'In-person' },
  { id: 'hybrid', label: 'Hybrid' },
];

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  availableLocations,
  availableSources,
  paidFilteredOut,
  activeCount,
  mobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  function toggleSource(src: SourcePlatform) {
    const exists = filters.sources.includes(src);
    const next = exists
      ? filters.sources.filter((s) => s !== src)
      : [...filters.sources, src];
    onChange({ ...filters, sources: next });
  }

  const content = (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ink-tertiary)]" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-[var(--ink)]">Filters</h2>
          {activeCount > 0 && (
            <span className="tabular-nums rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="ui-transition text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
          {mobileOpen && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="ui-transition flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Zero-fee note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-[var(--free-border)] bg-[var(--free-soft)] px-3 py-2.5">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--free)]" aria-hidden="true" />
        <p className="text-[12px] leading-snug text-[var(--ink-secondary)]">
          <span className="font-semibold text-[var(--free)]">₹0 entry enforced.</span>{' '}
          <span className="tabular-nums">{paidFilteredOut} paid</span> filtered out today.
        </p>
      </div>

      {/* Mode */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-[12px] font-medium text-[var(--ink-tertiary)]">Mode</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {MODES.map((m) => {
            const active = filters.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ ...filters, mode: m.id })}
                className={`ui-transition ui-press flex h-9 items-center justify-center rounded-md border text-[12px] font-medium cursor-pointer ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                }`}
                aria-pressed={active}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Location */}
      <div className="flex flex-col gap-2">
        <label htmlFor="location-filter" className="text-[12px] font-medium text-[var(--ink-tertiary)]">
          Location
        </label>
        <select
          id="location-filter"
          value={filters.locationFilter}
          onChange={(e) => onChange({ ...filters, locationFilter: e.target.value })}
          className="ui-transition h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)] hover:border-[var(--border-strong)]"
        >
          <option value="">All India</option>
          {availableLocations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Quick toggles */}
      <fieldset className="flex flex-col gap-2 border-t border-[var(--border)] pt-4">
        <legend className="mb-0.5 text-[12px] font-medium text-[var(--ink-tertiary)]">
          Preferences
        </legend>
        <label className="flex h-8 cursor-pointer items-center gap-2.5 text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]">
          <input
            type="checkbox"
            checked={filters.closingSoonOnly}
            onChange={(e) => onChange({ ...filters, closingSoonOnly: e.target.checked })}
            className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
          />
          <span>Closing within 7 days</span>
        </label>
        <label className="flex h-8 cursor-pointer items-center gap-2.5 text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]">
          <input
            type="checkbox"
            checked={filters.rewardOnly}
            onChange={(e) => onChange({ ...filters, rewardOnly: e.target.checked })}
            className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
          />
          <span>Has stipend or cash prize</span>
        </label>
      </fieldset>

      {/* Sources */}
      <fieldset className="flex flex-col gap-1.5 border-t border-[var(--border)] pt-4">
        <legend className="mb-0.5 text-[12px] font-medium text-[var(--ink-tertiary)]">
          Source
        </legend>
        {availableSources.map(({ source, count }) => {
          const checked = filters.sources.includes(source);
          return (
            <label
              key={source}
              className="flex h-8 cursor-pointer items-center justify-between text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <span className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSource(source)}
                  className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
                />
                <span>{source}</span>
              </span>
              <span className="tabular-nums text-[12px] text-[var(--ink-tertiary)]">{count}</span>
            </label>
          );
        })}
      </fieldset>
    </div>
  );

  if (mobileOpen) {
    return (
      <div
        className="fixed inset-0 z-50 flex lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Filter opportunities"
      >
        <div
          className="animate-overlay-in fixed inset-0 bg-black/60"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
        <aside className="relative z-10 flex h-full w-full max-w-[300px] flex-col bg-[var(--bg)] p-5 border-r border-[var(--border)]">
          <div className="flex-1 overflow-y-auto thin-scroll">{content}</div>
          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onCloseMobile}
              className="ui-transition ui-press h-10 w-full rounded-md bg-[var(--accent)] text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Show results
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <aside className="hidden w-[248px] shrink-0 lg:sticky lg:top-[84px] lg:block">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
        {content}
      </div>
    </aside>
  );
}
