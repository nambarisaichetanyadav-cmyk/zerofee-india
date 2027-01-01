import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, Search, X } from 'lucide-react';
import type { Destination, StationView } from '../../types/hackstation';

interface CommandPaletteProps {
  open: boolean;
  destinations: Destination[];
  onClose: () => void;
  onNavigate: (view: StationView) => void;
  onOpenDetail: (d: Destination) => void;
  onOpenSubmit: () => void;
}

const QUICK_ROUTES: { label: string; sub: string; view?: StationView; submit?: boolean }[] = [
  { label: 'Station Home', sub: 'Overview & live departures', view: 'station' },
  { label: 'Hackathons', sub: 'Filter all ₹0 free hackathons', view: 'hackathons' },
  { label: 'Internships, Quizzes & Contests', sub: 'Explore non-hackathon tracks', view: 'events' },
  { label: 'Team Finder', sub: 'Match complementary builders', view: 'crew' },
  { label: 'Community', sub: 'Crew channels & directory', view: 'community' },
  { label: 'My Tickets', sub: 'Saved & registered passes', view: 'tickets' },
  { label: 'Submit an Event', sub: 'Add a free ₹0 opportunity', submit: true },
];

export function CommandPalette({
  open,
  destinations,
  onClose,
  onNavigate,
  onOpenDetail,
  onOpenSubmit,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(id);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const routes = q
      ? QUICK_ROUTES.filter((r) => `${r.label} ${r.sub}`.toLowerCase().includes(q))
      : QUICK_ROUTES;
    const tickets =
      q.length >= 2
        ? destinations
            .filter(
              (d) =>
                d.title.toLowerCase().includes(q) ||
                d.organizer.toLowerCase().includes(q) ||
                d.source.toLowerCase().includes(q) ||
                (d.city || '').toLowerCase().includes(q) ||
                d.tags.some((t) => t.toLowerCase().includes(q))
            )
            .slice(0, 6)
        : [];
    return {
      routes,
      tickets,
      flat: [
        ...routes.map((r) => ({ type: 'route' as const, r })),
        ...tickets.map((d) => ({ type: 'ticket' as const, d })),
      ],
    };
  }, [query, destinations]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(results.flat.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results.flat[activeIdx]) {
        e.preventDefault();
        const item = results.flat[activeIdx];
        if (item.type === 'route') {
          if (item.r.submit) onOpenSubmit();
          else if (item.r.view) onNavigate(item.r.view);
        } else {
          onOpenDetail(item.d);
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeIdx, results.flat, onClose, onNavigate, onOpenDetail, onOpenSubmit]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh] isolate"
      role="dialog"
      aria-modal="true"
      aria-label="Quick station jump"
    >
      <div className="fixed inset-0 bg-black/80" onClick={onClose} aria-hidden="true" />
      <div className="relative z-20 w-full max-w-xl overflow-hidden rounded-xl border-2 border-[#FFD400] bg-[#141414] shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-[#2a2a2a] px-4">
          <Search className="h-4 w-4 shrink-0 text-[#FFD400]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a platform, hackathon, internship, or city…"
            className="h-12 w-full bg-transparent text-[14px] text-white placeholder:text-[#737373] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded border border-[#333] text-[#a3a3a3] hover:border-[#FFD400] hover:text-white cursor-pointer"
            aria-label="Close quick jump"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 thin-scroll">
          {results.flat.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-[#8a8a8a]">
              No platforms or tickets match “{query}”.
            </p>
          ) : (
            <>
              {results.routes.length > 0 && (
                <div className="mb-2">
                  <p className="px-2.5 py-1 font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#737373]">
                    Platforms
                  </p>
                  {results.routes.map((r, i) => {
                    const selected = i === activeIdx;
                    return (
                      <button
                        key={r.label}
                        type="button"
                        onMouseEnter={() => setActiveIdx(i)}
                        onClick={() => {
                          if (r.submit) onOpenSubmit();
                          else if (r.view) onNavigate(r.view);
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left cursor-pointer ${
                          selected ? 'bg-[#FFD400] text-[#0a0a0a]' : 'text-white hover:bg-[#1e1e1e]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            <span className="block font-ui text-[13px] font-bold">{r.label}</span>
                            <span className={`block text-[11px] ${selected ? 'text-[#0a0a0a]/75' : 'text-[#8a8a8a]'}`}>
                              {r.sub}
                            </span>
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.tickets.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#737373]">
                    Live Tickets
                  </p>
                  {results.tickets.map((d, j) => {
                    const flatIdx = results.routes.length + j;
                    const selected = flatIdx === activeIdx;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onMouseEnter={() => setActiveIdx(flatIdx)}
                        onClick={() => {
                          onOpenDetail(d);
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left cursor-pointer ${
                          selected ? 'bg-[#FFD400] text-[#0a0a0a]' : 'text-white hover:bg-[#1e1e1e]'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-ui text-[13px] font-bold">{d.title}</span>
                          <span className={`block truncate text-[11px] ${selected ? 'text-[#0a0a0a]/75' : 'text-[#8a8a8a]'}`}>
                            {d.organizer} · {d.kind}
                          </span>
                        </span>
                        <span className={`shrink-0 font-mono-num text-[10px] font-bold ${selected ? 'text-[#0a0a0a]' : 'text-[#FFD400]'}`}>
                          {d.closeDate}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#242424] bg-[#101010] px-4 py-2 font-mono-num text-[10px] text-[#737373]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span className="text-[#FFD400]">Ctrl+K / ⌘K</span>
        </div>
      </div>
    </div>
  );
}
