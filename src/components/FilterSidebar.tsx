import { ChevronDown, ShieldCheck, X } from 'lucide-react';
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
          <h2 className="text-[13px] font-semibold text-[var(--ink)]">Filters</h2>
          {activeCount > 0 && (
            <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--accent)]">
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
              className="ui-transition flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Quiet inline ₹0 note — no noisy outer box */}
      <div className="flex items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--free)]" aria-hidden="true" />
        <span>
          ₹0 entry only · <span className="tabular-nums">{paidFilteredOut} paid</span> blocked
        </span>
      </div>

      {/* Mode — calm pill list, zero stacked button borders */}
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-tertiary)]">
          Mode
        </legend>
        {MODES.map((m) => {
          const active = filters.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ ...filters, mode: m.id })}
              className={`ui-transition flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-left text-[13px] cursor-pointer ${
                active
                  ? 'bg-[var(--surface)] font-semibold text-[var(--ink)] shadow-[var(--card-shadow)] dark:bg-[var(--surface-muted)]'
                  : 'font-normal text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
              }`}
              aria-pressed={active}
            >
              <span>{m.label}</span>
              {active && (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </fieldset>

      {/* Location */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="location-filter"
          className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-tertiary)]"
        >
          Location
        </label>
        <div className="relative">
          <select
            id="location-filter"
            value={filters.locationFilter}
            onChange={(e) => onChange({ ...filters, locationFilter: e.target.value })}
            className="ui-transition h-9 w-full appearance-none rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-3 pr-8 text-[13px] text-[var(--ink)] hover:border-[var(--border-strong)]"
          >
            <option value="">All India</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Preferences */}
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-tertiary)]">
          Preferences
        </legend>
        <label className="flex h-7 cursor-pointer items-center gap-2.5 text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]">
          <input
            type="checkbox"
            checked={filters.closingSoonOnly}
            onChange={(e) => onChange({ ...filters, closingSoonOnly: e.target.checked })}
            className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
          />
          <span>Closing within 7 days</span>
        </label>
        <label className="flex h-7 cursor-pointer items-center gap-2.5 text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]">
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
      <fieldset className="flex flex-col gap-0.5">
        <legend className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-tertiary)]">
          Source
        </legend>
        {availableSources.map(({ source, count }) => {
          const checked = filters.sources.includes(source);
          return (
            <label
              key={source}
              className="flex h-7 cursor-pointer items-center justify-between text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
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
          className="animate-overlay-in fixed inset-0 bg-black/50"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
        <aside className="relative z-10 flex h-full w-full max-w-[300px] flex-col bg-[var(--bg)] p-5">
          <div className="flex-1 overflow-y-auto thin-scroll">{content}</div>
          <div className="mt-4 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onCloseMobile}
              className="ui-transition ui-press h-10 w-full rounded-lg bg-[var(--accent)] text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Show results
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <aside className="hidden w-[224px] shrink-0 lg:sticky lg:top-[80px] lg:block lg:max-h-[calc(100dvh-96px)] lg:overflow-y-auto lg:pr-2 thin-scroll">
      {content}
    </aside>
  );
}
