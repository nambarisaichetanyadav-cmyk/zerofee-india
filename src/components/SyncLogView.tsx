import { RefreshCw } from 'lucide-react';
import { formatNextSyncCountdown, formatSyncTimestamp } from '../lib/format';
import type { SyncMeta } from '../types';

interface SyncLogViewProps {
  meta: SyncMeta;
  onReloadSnapshot: () => void;
  reloading: boolean;
}

export function SyncLogView({ meta, onReloadSnapshot, reloading }: SyncLogViewProps) {
  return (
    <section className="page-container py-10">
      <div className="flex flex-col gap-5 border-b border-[var(--border)] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--ink)] sm:text-[32px]">
            Daily sync log
          </h1>
          <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
            Automated daily run at 05:30 IST via GitHub Actions pulls public feeds, filters out paid registrations, and updates the catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={onReloadSnapshot}
          disabled={reloading}
          className="ui-transition ui-press inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${reloading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{reloading ? 'Reloading…' : 'Reload snapshot'}</span>
        </button>
      </div>

      {/* Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <p className="text-[12px] font-medium text-[var(--ink-tertiary)]">Active ₹0 live</p>
          <p className="mt-2 font-[var(--font-display)] text-[28px] font-bold leading-none tabular-nums text-[var(--ink)]">
            {meta.totalFreeOpportunities}
          </p>
          <p className="mt-2 text-[12px] text-[var(--ink-secondary)]">
            + {meta.flagshipCount} official portals
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <p className="text-[12px] font-medium text-[var(--ink-tertiary)]">Paid filtered out</p>
          <p className="mt-2 font-[var(--font-display)] text-[28px] font-bold leading-none tabular-nums text-[var(--ink)]">
            {meta.totalPaidFilteredOut}
          </p>
          <p className="mt-2 text-[12px] text-[var(--ink-secondary)]">
            Blocked in latest run
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <p className="text-[12px] font-medium text-[var(--ink-tertiary)]">Closed auto-deleted</p>
          <p className="mt-2 font-[var(--font-display)] text-[28px] font-bold leading-none tabular-nums text-[var(--ink)]">
            {meta.prunedExpiredCount ?? 0}
          </p>
          <p className="mt-2 text-[12px] text-[var(--ink-secondary)]">
            Pruned automatically
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--card-shadow)]">
          <p className="text-[12px] font-medium text-[var(--ink-tertiary)]">Next daily sync</p>
          <p className="mt-2 font-[var(--font-display)] text-[28px] font-bold leading-none tabular-nums whitespace-nowrap text-[var(--ink)]">
            {formatNextSyncCountdown(meta.nextScheduledUtc)}
          </p>
          <p className="mt-2 text-[12px] text-[var(--ink-secondary)]">
            {formatSyncTimestamp(meta.lastSyncedIso)}
          </p>
        </div>
      </div>

      {/* Automated AI Audit status */}
      <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--card-shadow)]">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] font-semibold text-[var(--ink)]">
            Verification engine:{' '}
            <span className="text-[var(--accent)]">
              {meta.aiMode === 'gemini'
                ? 'Gemini 2.0 Flash AI Audit'
                : meta.aiMode === 'openai'
                  ? 'OpenAI GPT-4o mini AI Audit'
                  : 'Automated Rule Engine (LLM-ready)'}
            </span>
          </p>
          <span className="tabular-nums text-[12px] text-[var(--ink-tertiary)]">
            {meta.aiAuditedCount ?? meta.totalFreeOpportunities} audited
          </span>
        </div>
        <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
          {meta.aiNote}
        </p>
      </div>

      {/* Sources table */}
      <div className="mt-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-[var(--ink)]">Sources</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border)] text-[12px] text-[var(--ink-tertiary)]">
                <th className="px-5 py-3 font-medium">Platform</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Fetched</th>
                <th className="px-5 py-3 text-right font-medium">Kept (₹0)</th>
                <th className="px-5 py-3 text-right font-medium">Blocked (Paid)</th>
                <th className="px-5 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody>
              {meta.sourceReports.map((rep) => (
                <tr key={rep.source} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="px-5 py-3 font-medium text-[var(--ink)]">{rep.source}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--free)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--free)]" aria-hidden="true" />
                      {rep.status === 'ok' ? 'Synced' : rep.status === 'partial' ? 'Partial' : 'Skipped'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-[var(--ink-secondary)]">
                    {rep.fetchedCount}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums font-medium text-[var(--ink)]">
                    {rep.keptFreeCount}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-[var(--ink-secondary)]">
                    {rep.rejectedPaidCount}
                  </td>
                  <td className="px-5 py-3 text-[12px] text-[var(--ink-tertiary)]">
                    {rep.note || 'OK'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Blocked paid samples */}
      {meta.rejectedPaidSamples.length > 0 && (
        <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="border-b border-[var(--border)] px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-[var(--ink)]">
              Paid entries excluded in latest sync
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {meta.rejectedPaidSamples.map((sample, idx) => (
              <li
                key={`${sample.source}-${idx}`}
                className="flex flex-col gap-1 px-5 py-3 text-[13px] sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="truncate text-[var(--ink)]">{sample.title}</span>
                <span className="shrink-0 text-[12px] text-[var(--ink-tertiary)]">
                  {sample.source} · {sample.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Pruned expired samples */}
      {meta.prunedSamples && meta.prunedSamples.length > 0 && (
        <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
          <div className="border-b border-[var(--border)] px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-[var(--ink)]">
              Recently pruned closed registrations
            </h2>
          </div>
          <ul className="divide-y divide-[var(--border)]">
            {meta.prunedSamples.map((sample, idx) => (
              <li
                key={`pruned-${sample.source}-${idx}`}
                className="flex flex-col gap-1 px-5 py-3 text-[13px] sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="truncate text-[var(--ink)]">{sample.title}</span>
                <span className="shrink-0 text-[12px] text-[var(--ink-tertiary)]">
                  {sample.source} · {sample.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* CLI note */}
      <div className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[14px] font-semibold text-[var(--ink)]">Manual sync</h2>
        <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
          Workflow schedule: <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[12px]">.github/workflows/daily-sync.yml</code> (00:00 UTC / 05:30 IST daily).
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-[12px] text-[var(--ink)]">
          <code>npm run sync &amp;&amp; npm run build</code>
        </pre>
      </div>
    </section>
  );
}
