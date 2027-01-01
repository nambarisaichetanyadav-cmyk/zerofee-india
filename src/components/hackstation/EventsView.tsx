import { useMemo, useState } from 'react';
import { CalendarPlus, Loader2, LocateFixed, Search, X } from 'lucide-react';
import { haversineKm, requestBrowserLocation, resolveCityCoords } from '../../lib/geo';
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
  const [city, setCity] = useState('');
  const [nearPoint, setNearPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [visible, setVisible] = useState(16);

  const events = useMemo(() => destinations.filter((d) => !d.isHackathon), [destinations]);
  const cities = useMemo(() => {
    const s = new Set<string>();
    for (const d of events) if (d.mode !== 'online' && d.city && d.city.length > 1) s.add(d.city);
    return [...s].sort();
  }, [events]);
  const countsByKind = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of events) map.set(d.kind, (map.get(d.kind) || 0) + 1);
    return map;
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cNeedle = city.trim().toLowerCase();
    return events.filter((d) => {
      if (kind !== 'all' && d.kind !== kind) return false;
      if (mode !== 'all' && d.mode !== mode) return false;
      if (cNeedle) {
        const hay = (d.city || d.location).toLowerCase();
        if (hay.includes(cNeedle)) {
          // matched directly
        } else if (nearPoint && d.mode !== 'online') {
          const dc = resolveCityCoords(d.city) || resolveCityCoords(d.location);
          if (!dc || haversineKm(nearPoint.lat, nearPoint.lon, dc[0], dc[1]) > 250) return false;
        } else {
          return false;
        }
      }
      if (!q) return true;
      return `${d.title} ${d.organizer} ${d.kind} ${d.location} ${d.tags.join(' ')}`.toLowerCase().includes(q);
    });
  }, [events, kind, mode, query, city, nearPoint]);

  async function handleNearMe() {
    setLocating(true);
    setGeoMsg(null);
    try {
      const pt = await requestBrowserLocation();
      setCity(pt.label);
      setNearPoint({ lat: pt.lat, lon: pt.lon });
      setMode('all');
      setVisible(16);
    } catch (err) {
      setGeoMsg(err instanceof Error ? err.message : 'Could not detect location.');
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="station-container bg-[#0a0a0a] py-10 text-white">
      <div className="border-b border-[#262626] pb-5">
        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFD400]">Tech Departures &amp; Schedules</p>
        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-[38px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[46px]">
            Internships, Quizzes &amp; Events
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center rounded-xl border border-[#303030] bg-[#141414] px-3 focus-within:border-[#FFD400] sm:w-56">
              <Search className="h-4 w-4 shrink-0 text-[#FFD400]" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search internships, contests…" aria-label="Search events" className="h-10 w-full bg-transparent px-2 text-[13px] text-white placeholder:text-[#737373] focus:outline-none" />
            </div>
            <div className="relative flex items-center">
              <input
                list="ev-city-list"
                value={city}
                onChange={(e) => {
                  const val = e.target.value;
                  setCity(val);
                  const c = resolveCityCoords(val);
                  setNearPoint(c ? { lat: c[0], lon: c[1] } : null);
                }}
                placeholder="City…"
                aria-label="Filter events by city"
                className="h-10 w-36 rounded-xl border border-[#303030] bg-[#141414] px-3 pr-7 text-[13px] text-white placeholder:text-[#737373] focus:border-[#FFD400] focus:outline-none"
              />
              {city && (
                <button
                  type="button"
                  onClick={() => { setCity(''); setNearPoint(null); setGeoMsg(null); }}
                  className="absolute right-2 text-[#a3a3a3] hover:text-white cursor-pointer"
                  aria-label="Clear city filter"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <datalist id="ev-city-list">{cities.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              className="rail-btn-ghost h-10 gap-1.5 px-3 text-[12px] uppercase disabled:opacity-60 cursor-pointer"
            >
              {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <LocateFixed className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" />}
              <span>{locating ? 'Locating…' : 'Near Me'}</span>
            </button>
            <select aria-label="Filter event mode" value={mode} onChange={(e) => setMode(e.target.value as 'all' | 'online' | 'offline' | 'hybrid')} className="h-10 rounded-xl border border-[#303030] bg-[#141414] px-3 text-[13px] font-medium text-white">
              <option value="all">All modes</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>
      </div>

      {geoMsg && (
        <p className="mt-3 rounded-lg border border-[#FFD400]/40 bg-[#FFD400]/10 px-3 py-2 text-[12px] text-[#FFD400]">
          {geoMsg}
        </p>
      )}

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
          <div className="mt-5 flex flex-col gap-3.5">
            {filtered.slice(0, visible).map((d, idx) => (
              <TicketCard key={d.id} destination={d} priority={idx < 3} saved={savedIds.has(d.id)} registered={registeredIds.has(d.id)} onToggleSave={onToggleSave} onOpenDetail={onOpenDetail} />
            ))}
          </div>
          {visible < filtered.length && (
            <div className="mt-8 flex justify-center">
              <button type="button" onClick={() => setVisible((v) => v + 16)} className="rail-btn-ghost h-10 px-6 text-[13px] uppercase tracking-wider cursor-pointer">
                Load more ({filtered.length - visible} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
