import { useMemo } from 'react';
import { CalendarPlus, Download, ArrowUpRight } from 'lucide-react';
import { buildGoogleCalendarUrl, downloadIcsFile } from '../lib/calendar';
import { CATEGORY_META, MODE_LABEL, formatLiveDeadline } from '../lib/format';
import type { Opportunity } from '../types';

interface CalendarViewProps {
  opportunities: Opportunity[];
  onOpenDetail: (opp: Opportunity) => void;
}

interface DayGroup {
  key: string;
  heading: string;
  items: Opportunity[];
}

export function CalendarView({ opportunities, onOpenDetail }: CalendarViewProps) {
  const groups = useMemo<DayGroup[]>(() => {
    const dated = opportunities
      .filter((o) => o.deadlineIso && !Number.isNaN(new Date(o.deadlineIso).getTime()))
      .sort((a, b) => new Date(a.deadlineIso!).getTime() - new Date(b.deadlineIso!).getTime());

    const map = new Map<string, DayGroup>();
    const istOpts: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    };
    const todayKey = new Intl.DateTimeFormat('en-CA', istOpts).format(new Date());
    const tmrw = new Date(Date.now() + 86400000);
    const tomorrowKey = new Intl.DateTimeFormat('en-CA', istOpts).format(tmrw);

    for (const opp of dated) {
      const d = new Date(opp.deadlineIso!);
      const key = new Intl.DateTimeFormat('en-CA', istOpts).format(d);
      const pretty = d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      });
      const heading =
        key === todayKey
          ? `Today · ${pretty}`
          : key === tomorrowKey
            ? `Tomorrow · ${pretty}`
            : pretty;
      const g = map.get(key) || { key, heading, items: [] };
      g.items.push(opp);
      map.set(key, g);
    }

    return [...map.values()].slice(0, 20);
  }, [opportunities]);

  return (
    <section className="page-container py-10">
      <div className="border-b border-[var(--border)] pb-7">
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--ink)] sm:text-[32px]">
          Deadline calendar
        </h1>
        <p className="mt-2 max-w-xl text-[14px] text-[var(--ink-secondary)]">
          Upcoming verified ₹0 deadlines and coding rounds in chronological order. Add any event straight to Google Calendar or download an <code>.ics</code> invite.
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-12 text-center text-[14px] text-[var(--ink-secondary)]">
          No upcoming dated deadlines found right now.
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {groups.map((group) => (
            <div key={group.key}>
              <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-tertiary)]">
                {group.heading}
                <span className="ml-2 tabular-nums text-[var(--ink-secondary)]">
                  ({group.items.length})
                </span>
              </h2>

              <div className="flex flex-col gap-2">
                {group.items.map((opp) => {
                  const gcal = buildGoogleCalendarUrl(opp);
                  const cat = CATEGORY_META[opp.category];
                  return (
                    <article
                      key={opp.id}
                      className="ui-transition flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <span className="rounded-md bg-[var(--free-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--free)]">
                            ₹0 Free
                          </span>
                          <span className="text-[var(--ink-tertiary)]">{cat.label}</span>
                          <span className="text-[var(--ink-tertiary)]">·</span>
                          <span className="text-[var(--ink-tertiary)]">
                            {MODE_LABEL[opp.mode]}
                            {opp.mode !== 'online' && opp.city ? ` (${opp.city})` : ''}
                          </span>
                          <span className="text-[var(--ink-tertiary)]">·</span>
                          <span className="tabular-nums text-[var(--ink-secondary)]">
                            {formatLiveDeadline(opp.deadlineIso, opp.deadlineLabel)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenDetail(opp)}
                          className="mt-1 block max-w-full truncate text-left text-[14px] font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          {opp.title}
                        </button>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {gcal && (
                          <a
                            href={gcal}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ui-transition inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-muted)] px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)] whitespace-nowrap"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Google Cal</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => downloadIcsFile(opp)}
                          className="ui-transition inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--surface-muted)] px-2.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--border)] hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                          aria-label={`Download ICS for ${opp.title}`}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>.ics</span>
                        </button>
                        <a
                          href={opp.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ui-transition inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--accent)] px-3 text-[12px] font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
                        >
                          <span>Apply</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
