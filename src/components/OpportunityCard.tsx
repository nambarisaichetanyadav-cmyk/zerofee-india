import { memo } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  Check,
  Globe,
  MapPin,
} from 'lucide-react';
import { CATEGORY_META, MODE_LABEL, formatLiveDeadline, isClosingSoon } from '../lib/format';
import type { Opportunity } from '../types';

interface OpportunityCardProps {
  opportunity: Opportunity;
  viewMode: 'grid' | 'list';
  saved: boolean;
  applied: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (opp: Opportunity) => void;
}

function cleanReward(label: string | null): string | null {
  if (!label) return null;
  const trimmed = label.trim();
  if (
    /see\s+(official\s+)?(details|page|listing|contest)/i.test(trimmed) ||
    /^\$\s*0\b/i.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

export const OpportunityCard = memo(function OpportunityCard({
  opportunity: opp,
  viewMode,
  saved,
  applied,
  onToggleSave,
  onOpenDetail,
}: OpportunityCardProps) {
  const cat = CATEGORY_META[opp.category];
  const closingSoon = isClosingSoon(opp);
  const reward = cleanReward(opp.rewardLabel);
  const deadlineText = formatLiveDeadline(opp.deadlineIso, opp.deadlineLabel);

  if (viewMode === 'list') {
    return (
      <article className="card-cv ui-transition group flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] hover:shadow-[var(--card-shadow-hover)] sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-[var(--free-soft)] px-2 py-0.5 text-[11px] font-semibold leading-none text-[var(--free)]">
              ₹0 Free
            </span>
            <span className="text-[12px] text-[var(--ink-tertiary)]">{cat.label}</span>
            <span className="text-[12px] text-[var(--ink-tertiary)]">·</span>
            <span className="text-[12px] text-[var(--ink-tertiary)]">{opp.source}</span>
            {applied && (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)]">
                <Check className="h-3 w-3" aria-hidden="true" />
                Applied
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(opp)}
            className="mt-1.5 block max-w-full truncate text-left font-[var(--font-display)] text-[15px] font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] cursor-pointer"
          >
            {opp.title}
          </button>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-secondary)]">
            <span className="max-w-[240px] truncate" title={opp.organizer}>
              {opp.organizer}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--ink-tertiary)]">
              {opp.mode === 'online' ? (
                <Globe className="h-3 w-3" aria-hidden="true" />
              ) : (
                <MapPin className="h-3 w-3" aria-hidden="true" />
              )}
              {MODE_LABEL[opp.mode]}
              {opp.mode !== 'online' && opp.city ? ` · ${opp.city}` : ''}
            </span>
            <span
              className={`inline-flex items-center gap-1 tabular-nums ${
                closingSoon ? 'font-medium text-[var(--warn)]' : 'text-[var(--ink-tertiary)]'
              }`}
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {deadlineText}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 pt-1 sm:pt-0">
          {reward && (
            <span className="mr-2 hidden text-[12px] font-medium tabular-nums text-[var(--ink-secondary)] xl:inline">
              {reward}
            </span>
          )}
          <button
            type="button"
            onClick={() => onToggleSave(opp.id)}
            className={`ui-transition ui-press flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
              saved
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'text-[var(--ink-tertiary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
            }`}
            aria-label={saved ? `Remove ${opp.title} from saved` : `Save ${opp.title}`}
            aria-pressed={saved}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onOpenDetail(opp)}
            className="ui-transition ui-press inline-flex h-8 items-center rounded-lg bg-[var(--surface-muted)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
          >
            Details
          </button>
          <a
            href={opp.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-transition ui-press inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--accent)] px-3 text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
          >
            <span>Apply</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </article>
    );
  }

  return (
    <article className="card-cv ui-transition group flex h-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] hover:shadow-[var(--card-shadow-hover)]">
      {/* Top Row: Borderless calm badge + bookmark */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center rounded-md bg-[var(--free-soft)] px-2 py-0.5 text-[11px] font-semibold leading-none text-[var(--free)]">
            ₹0 Free
          </span>
          <span className="truncate text-[12px] text-[var(--ink-tertiary)]">
            {cat.label}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(opp.id)}
          className={`ui-transition ui-press -mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg cursor-pointer ${
            saved
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'text-[var(--ink-tertiary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
          }`}
          aria-label={saved ? `Remove ${opp.title} from saved` : `Save ${opp.title}`}
          aria-pressed={saved}
        >
          <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Title & Organizer */}
      <button
        type="button"
        onClick={() => onOpenDetail(opp)}
        className="mt-3.5 line-clamp-2 text-left font-[var(--font-display)] text-[15px] font-semibold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)] cursor-pointer"
      >
        {opp.title}
      </button>
      <p
        className="mt-1 truncate text-[13px] text-[var(--ink-secondary)]"
        title={opp.organizer}
      >
        {opp.organizer}
      </p>

      {/* Essential Meta — clean whitespace, no extra divider lines */}
      <div className="mt-4 flex flex-col gap-1.5 text-[12px]">
        <div className="flex items-center justify-between gap-2 text-[var(--ink-secondary)]">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            {opp.mode === 'online' ? (
              <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />
            )}
            <span className="truncate">
              {MODE_LABEL[opp.mode]}
              {opp.mode !== 'online' && opp.city ? ` · ${opp.city}` : ''}
            </span>
          </span>
          <span className="shrink-0 text-[var(--ink-tertiary)]">{opp.source}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex min-w-0 items-center gap-1.5 tabular-nums ${
              closingSoon ? 'font-medium text-[var(--warn)]' : 'text-[var(--ink-secondary)]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
            <span className="truncate">{deadlineText}</span>
          </span>
        </div>

        {reward && (
          <p className="truncate pt-1 text-[12px] font-semibold tabular-nums text-[var(--ink)]">
            {opp.rewardKind === 'stipend' ? `Stipend: ${reward}` : reward}
          </p>
        )}
      </div>

      {/* Calm Action Row: quiet filled secondary + single primary cobalt */}
      <div className="mt-auto flex items-center gap-2 pt-5">
        <button
          type="button"
          onClick={() => onOpenDetail(opp)}
          className="ui-transition ui-press flex h-9 flex-1 items-center justify-center rounded-lg bg-[var(--surface-muted)] px-3 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
        >
          Details
        </button>
        <a
          href={opp.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`ui-transition ui-press flex h-9 flex-1 items-center justify-center gap-1 rounded-lg px-3 text-[13px] font-semibold whitespace-nowrap ${
            applied
              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
          }`}
        >
          {applied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Applied</span>
            </>
          ) : (
            <>
              <span>Apply</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </a>
      </div>
    </article>
  );
});
