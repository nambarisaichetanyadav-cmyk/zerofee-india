import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Flag,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildGoogleCalendarUrl,
  buildWhatsAppShareUrl,
  downloadIcsFile,
} from '../lib/calendar';
import {
  CATEGORY_META,
  MODE_LABEL,
  formatCount,
  formatLiveDeadline,
  formatSyncTimestamp,
} from '../lib/format';
import type { Opportunity } from '../types';

interface OpportunityDrawerProps {
  opportunity: Opportunity | null;
  onClose: () => void;
  saved: boolean;
  applied: boolean;
  reported: boolean;
  onToggleSave: (id: string) => void;
  onToggleApplied: (id: string) => void;
  onReportPaid: (id: string) => void;
}

export function OpportunityDrawer({
  opportunity: opp,
  onClose,
  saved,
  applied,
  reported,
  onToggleSave,
  onToggleApplied,
  onReportPaid,
}: OpportunityDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!opp) return;
    setCopied(false);
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [opp, onClose]);

  if (!opp) return null;
  const cat = CATEGORY_META[opp.category];
  const reward =
    opp.rewardLabel &&
    !/^\$\s*0\b/i.test(opp.rewardLabel) &&
    !/see\s+(official\s+)?(details|page|listing|contest)/i.test(opp.rewardLabel)
      ? opp.rewardLabel
      : 'Check official page';
  const deadlineText = formatLiveDeadline(opp.deadlineIso, opp.deadlineLabel);
  const gcalUrl = buildGoogleCalendarUrl(opp);
  const whatsappTeamUrl = buildWhatsAppShareUrl(opp, opp.category === 'hackathon' || opp.category === 'competition');

  async function handleCopy() {
    if (!opp) return;
    try {
      await navigator.clipboard.writeText(opp.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div
        className="animate-overlay-in fixed inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-drawer-in relative z-10 flex h-full w-full max-w-[480px] flex-col border-l border-[var(--border)] bg-[var(--surface)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded border border-[var(--free-border)] bg-[var(--free-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--free)]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                ₹0 Free
              </span>
              <span className="text-[12px] text-[var(--ink-tertiary)]">{cat.label}</span>
              <span className="text-[12px] text-[var(--ink-tertiary)]">·</span>
              <span className="text-[12px] text-[var(--ink-tertiary)]">{opp.source}</span>
            </div>
            <h2
              id="drawer-title"
              className="mt-2.5 text-[19px] font-bold leading-snug text-[var(--ink)]"
            >
              {opp.title}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">{opp.organizer}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="ui-transition ui-press flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] cursor-pointer"
            aria-label="Close details"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 thin-scroll">
          <div className="flex items-start gap-2.5 rounded-lg border border-[var(--free-border)] bg-[var(--free-soft)] px-3.5 py-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--free)]" aria-hidden="true" />
            <p className="text-[13px] leading-snug text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--free)]">Verified ₹0 entry fee.</span>{' '}
              {opp.feeVerifiedNote}. Confirm final eligibility on the official page.
            </p>
          </div>

          <dl className="mt-6 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13px]">
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-[var(--ink-tertiary)]">Mode &amp; location</dt>
              <dd className="text-right font-medium text-[var(--ink)]">
                {MODE_LABEL[opp.mode]} · {opp.location}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-[var(--ink-tertiary)]">Deadline</dt>
              <dd className="text-right font-medium tabular-nums text-[var(--ink)]">
                {deadlineText}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-[var(--ink-tertiary)]">
                {opp.rewardKind === 'stipend' ? 'Stipend' : 'Prizes'}
              </dt>
              <dd className="text-right font-medium tabular-nums text-[var(--ink)]">
                {reward}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <dt className="text-[var(--ink-tertiary)]">Team &amp; entries</dt>
              <dd className="text-right font-medium tabular-nums text-[var(--ink)]">
                {opp.teamSizeLabel || 'Individual / Team'}
                {opp.participantsCount > 0 ? ` · ${formatCount(opp.participantsCount)} registered` : ''}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <h3 className="text-[12px] font-medium text-[var(--ink-tertiary)]">Overview</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
              {opp.description}
            </p>
          </div>

          {opp.eligibility.length > 0 && (
            <div className="mt-5">
              <h3 className="text-[12px] font-medium text-[var(--ink-tertiary)]">Eligibility</h3>
              <p className="mt-1.5 text-[13px] text-[var(--ink)]">
                {opp.eligibility.join(', ')}
              </p>
            </div>
          )}

          {opp.tags.length > 0 && (
            <div className="mt-5">
              <h3 className="text-[12px] font-medium text-[var(--ink-tertiary)]">Tags</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {opp.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[12px] text-[var(--ink-secondary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Calendar & Team Invite Quick Actions */}
          <div className="mt-6 flex flex-wrap gap-2">
            {gcalUrl && (
              <a
                href={gcalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)]"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add to Google Calendar</span>
              </a>
            )}
            {opp.deadlineIso && (
              <button
                type="button"
                onClick={() => downloadIcsFile(opp)}
                className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .ics</span>
              </button>
            )}
            <a
              href={whatsappTeamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share / find teammates</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4 text-[12px] text-[var(--ink-tertiary)]">
            <span>Synced {formatSyncTimestamp(opp.syncedAtIso)}</span>
            <button
              type="button"
              onClick={() => onReportPaid(opp.id)}
              disabled={reported}
              className="ui-transition inline-flex items-center gap-1.5 font-medium hover:text-[var(--ink)] disabled:text-[var(--warn)] cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{reported ? 'Flagged locally' : 'Report fee or broken link'}</span>
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 border-t border-[var(--border)] px-6 py-4">
          <a
            href={opp.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-transition ui-press flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <span>Open official registration page</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(opp.id)}
              className={`ui-transition ui-press flex h-9 items-center justify-center gap-1.5 rounded-md border text-[12px] font-medium cursor-pointer ${
                saved
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
              }`}
              aria-pressed={saved}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleApplied(opp.id)}
              className={`ui-transition ui-press flex h-9 items-center justify-center gap-1.5 rounded-md border text-[12px] font-medium cursor-pointer ${
                applied
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
              }`}
              aria-pressed={applied}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{applied ? 'Applied' : 'Mark applied'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="ui-transition ui-press flex h-9 items-center justify-center gap-1.5 rounded-md border border-[var(--border)] text-[12px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--free)]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
