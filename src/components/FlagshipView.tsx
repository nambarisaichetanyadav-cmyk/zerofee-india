import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, ShieldCheck } from 'lucide-react';
import { CATEGORY_META, MODE_LABEL } from '../lib/format';
import type { FlagshipPortal, OpportunityCategory } from '../types';

interface FlagshipViewProps {
  portals: FlagshipPortal[];
}

const CATEGORIES: { id: OpportunityCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'internship', label: 'Internships' },
  { id: 'competition', label: 'Competitions' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'fellowship', label: 'Fellowships' },
];

export function FlagshipView({ portals }: FlagshipViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<OpportunityCategory | 'all'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return portals.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.organizer.toLowerCase().includes(q) ||
        p.highlights.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [portals, query, category]);

  return (
    <section className="page-container py-10">
      <div className="flex flex-col gap-5 border-b border-[var(--border)] pb-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--ink)] sm:text-[32px]">
            Official portals
          </h1>
          <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
            Direct ₹0-entry links to India’s major government, PSU, campus, and global tech programs.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SIH, ISRO, TCS, Google…"
            aria-label="Search official portals"
            className="ui-transition h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] hover:border-[var(--border-strong)] focus:border-[var(--accent)]"
          />
        </div>
      </div>

      <div
        className="mt-5 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter official portals by category"
      >
        {CATEGORIES.map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(c.id)}
              className={`ui-transition ui-press h-8 rounded-md border px-3 text-[13px] font-medium cursor-pointer ${
                active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <p className="text-[14px] font-medium text-[var(--ink)]">
            No portals match “{query}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="mt-3 text-[13px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            Clear search and filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((portal) => {
            const cat = CATEGORY_META[portal.category];
            return (
              <article
                key={portal.id}
                className="ui-transition flex h-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] hover:shadow-[var(--card-shadow-hover)]"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--free-border)] bg-[var(--free-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--free)]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    ₹0 Official
                  </span>
                  <span className="text-[12px] text-[var(--ink-tertiary)]">{cat.label}</span>
                </div>

                <h2 className="mt-3 text-[16px] font-semibold text-[var(--ink)]">
                  {portal.name}
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--ink-tertiary)]">
                  {portal.organizer}
                </p>

                <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {portal.highlights}
                </p>

                <dl className="mt-4 flex flex-col gap-1.5 border-t border-[var(--border)] pt-3 text-[12px]">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-[var(--ink-tertiary)]">Cycle</dt>
                    <dd className="text-right text-[var(--ink)]">{portal.cycle}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-[var(--ink-tertiary)]">Mode</dt>
                    <dd className="text-[var(--ink)]">{MODE_LABEL[portal.mode]}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-[var(--ink-tertiary)]">Eligibility</dt>
                    <dd className="text-right text-[var(--ink-secondary)]">{portal.audience}</dd>
                  </div>
                </dl>

                <div className="mt-auto pt-4">
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ui-transition ui-press flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-transparent text-[13px] font-medium text-[var(--ink)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                  >
                    <span>Visit portal</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
