import { Moon, Plus, ShieldCheck, Sun } from 'lucide-react';
import type { ActiveView } from '../types';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  savedCount: number;
  totalFreeCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSubmit: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string; mobileLabel: string }[] = [
  { id: 'discover', label: 'Discover', mobileLabel: 'Discover' },
  { id: 'cities', label: 'Cities', mobileLabel: 'Cities' },
  { id: 'calendar', label: 'Calendar', mobileLabel: 'Calendar' },
  { id: 'flagship', label: 'Portals', mobileLabel: 'Portals' },
  { id: 'sync', label: 'Sync', mobileLabel: 'Sync' },
  { id: 'saved', label: 'Saved', mobileLabel: 'Saved' },
];

export function Header({
  activeView,
  onChangeView,
  savedCount,
  totalFreeCount,
  theme,
  onToggleTheme,
  onOpenSubmit,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--header-bg)]/95 backdrop-blur-sm">
      <div className="page-container flex h-[60px] items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onChangeView('discover')}
          className="ui-transition ui-press flex shrink-0 items-center gap-2.5 text-left cursor-pointer"
          aria-label="ZeroFee home"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-[var(--font-display)] text-[15px] font-bold tracking-tight text-[var(--ink)]">
            ZeroFee
          </span>
        </button>

        {/* Desktop Nav */}
        <nav
          className="hidden items-center gap-0.5 md:flex"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map(({ id, label }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeView(id)}
                className={`ui-transition ui-press relative inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-[13px] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-muted)] text-[var(--ink)] font-semibold'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span>{label}</span>
                {id === 'saved' && savedCount > 0 && (
                  <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--accent)]">
                    {savedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeView('sync')}
            className="ui-transition hidden h-8 items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] xl:inline-flex cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--free)]" aria-hidden="true" />
            <span className="tabular-nums">{totalFreeCount} free</span>
          </button>

          <button
            type="button"
            onClick={onOpenSubmit}
            className="ui-transition ui-press inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--surface-muted)] px-2.5 text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Submit</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="ui-transition ui-press flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav — cleanly scrollable strip */}
      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-[var(--border)] px-2.5 py-1.5 md:hidden thin-scroll"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ id, mobileLabel }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeView(id)}
              className={`ui-transition shrink-0 inline-flex h-8 items-center justify-center gap-1 rounded-lg px-3 text-[12px] font-medium whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--surface-muted)] text-[var(--ink)] font-semibold'
                  : 'text-[var(--ink-secondary)]'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <span>{mobileLabel}</span>
              {id === 'saved' && savedCount > 0 && (
                <span className="tabular-nums text-[11px] font-semibold text-[var(--accent)]">
                  {savedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
