import { useMemo, useState } from 'react';
import { CalendarPlus, Search } from 'lucide-react';
import type { Destination, DestinationKind } from '../../types/hackstation';
import { TicketCard } from './TicketCard';

interface EventsViewProps {
  destinations: Destination[];
  savedIds: Set<string>;
  registeredIds: Set<string>;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

const EVENT_KINDS: { id: 'all' | DestinationKind; label: string }[] = [
  { id: 'all', label: 'All Departures' },
  { id: 'competition', label: 'Coding Competitions' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'internship', label: 'Internships' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'conference', label: 'Conferences' },
  { id: 'meetup', label: 'Meetups' },
  { id: 'webinar', label: 'Webinars' },
  { id: 'talk', label: 'Tech Talks' },
  { id: 'startup', label: 'Startup Events' },
];

export function EventsView({ destinations, savedIds, registeredIds, onToggleSave, onOpenDetail }: EventsViewProps) {
  const [kind, setKind] = useState<'all' | DestinationKind>('all');
  const [mode, setMode] = useState<'all' | 'online' | 'offline' | 'hybrid'>('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(24);

  const events = useMemo(() => destinations.filter((d) => !d.isHackathon), [destinations]);
  const countsByKind = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of events) map.set(d.kind, (map.get(d.kind) || 0) + 1);
    return map;
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((d) => {
      if (kind !== 'all' && d.kind !== kind) return false;
      if (mode !== 'all' && d.mode !== mode) return false;
      if (!q) return true;
      return `${d.title} ${d.organizer} ${d.kind} ${d.location} ${d.tags.join(' ')}`.toLowerCase().includes(q);
    });
  }, [events, kind, mode, query]);

  return (
    <div className="station-container bg-[#0a0a0a] py-10 text-white">
      <div className="border-b border-[#262626] pb-5">
        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFD400]">Tech Departures &amp; Schedules</p>
        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-[38px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[46px]">
            Internships, Quizzes &amp; Events
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center rounded-xl border border-[#303030] bg-[#141414] px-3 focus-within:border-[#FFD400] sm:w-64">
              <Search className="h-4 w-4 shrink-0 text-[#FFD400]" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search internships, contests…" aria-label="Search events" className="h-10 w-full bg-transparent px-2 text-[13px] text-white placeholder:text-[#737373] focus:outline-none" />
            </div>
            <select aria-label="Filter event mode" value={mode} onChange={(e) => setMode(e.target.value as 'all' | 'online' | 'offline' | 'hybrid')} className="h-10 rounded-xl border border-[#303030] bg-[#141414] px-3 text-[13px] font-medium text-white">
              <option value="all">All modes</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {EVENT_KINDS.map((k) => {
          const active = kind === k.id;
          const cnt = k.id === 'all' ? events.length : countsByKind.get(k.id) || 0;
          if (k.id !== 'all' && cnt === 0) return null;
          return (
            <button key={k.id} type="button" onClick={() => { setKind(k.id); setVisible(24); }} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-[13px] font-bold uppercase tracking-wider cursor-pointer tabular-nums transition-colors ${active ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#303030] bg-[#141414] text-[#d4d4d4] hover:border-[#FFD400]'}`}>
              {k.label} ({cnt})
            </button>
          );
        })}
      </div>

      <p className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#a3a3a3]">
        <CalendarPlus className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" />
        Open any ticket to export directly to Google Calendar or download an <code className="text-[#FFD400]">.ics</code> pass.
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#2a2a2a] bg-[#141414] p-12 text-center">
          <p className="font-display text-[20px] font-bold uppercase text-white">No events departing on this track yet</p>
          <p className="mt-1 text-[13px] text-[#a3a3a3]">Try another category or submit an event using the top-right button.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.slice(0, visible).map((d) => (
              <TicketCard key={d.id} destination={d} saved={savedIds.has(d.id)} registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
            ))}
          </div>
          {visible < filtered.length && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={() => setVisible((v) => v + 24)} className="rail-btn-ghost h-10 px-6 text-[13px] uppercase tracking-wider cursor-pointer">
                Load more ({filtered.length - visible} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
