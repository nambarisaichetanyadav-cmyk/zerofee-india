import { useMemo, useState } from 'react';
import { Globe, LocateFixed, MapPin, ArrowRight } from 'lucide-react';
import { getCityCoords, haversineKm } from '../lib/calendar';
import type { Opportunity } from '../types';

interface CitiesViewProps {
  opportunities: Opportunity[];
  onSelectCity: (city: string) => void;
  onSelectOnline: () => void;
}

interface CityEntry {
  name: string;
  total: number;
  hackathons: number;
  internships: number;
  other: number;
  distanceKm: number | null;
}

export function CitiesView({
  opportunities,
  onSelectCity,
  onSelectOnline,
}: CitiesViewProps) {
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locStatus, setLocStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [query, setQuery] = useState('');

  const onlineCount = useMemo(
    () => opportunities.filter((o) => o.mode === 'online').length,
    [opportunities]
  );

  const cities = useMemo<CityEntry[]>(() => {
    const map = new Map<string, { name: string; total: number; hackathons: number; internships: number; other: number }>();
    for (const o of opportunities) {
      if (o.mode === 'online') continue;
      const rawCity = (o.city || '').trim();
      if (!rawCity || rawCity.length < 2) continue;
      // Normalize Bengaluru/Bangalore
      const norm = /^bangalore$/i.test(rawCity) ? 'Bengaluru' : rawCity;
      const key = norm.toLowerCase();
      const curr = map.get(key) || { name: norm, total: 0, hackathons: 0, internships: 0, other: 0 };
      curr.total++;
      if (o.category === 'hackathon') curr.hackathons++;
      else if (o.category === 'internship') curr.internships++;
      else curr.other++;
      map.set(key, curr);
    }

    const q = query.trim().toLowerCase();
    return [...map.values()]
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => {
        const coords = getCityCoords(c.name);
        const distanceKm =
          userCoords && coords
            ? haversineKm(userCoords[0], userCoords[1], coords[0], coords[1])
            : null;
        return { ...c, distanceKm };
      })
      .sort((a, b) => {
        if (userCoords) {
          const da = a.distanceKm ?? 99999;
          const db = b.distanceKm ?? 99999;
          if (da !== db) return da - db;
        }
        return b.total - a.total;
      });
  }, [opportunities, userCoords, query]);

  function handleLocate() {
    if (!navigator.geolocation) {
      setLocStatus('error');
      return;
    }
    setLocStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        setLocStatus('idle');
      },
      () => {
        setLocStatus('error');
      },
      { timeout: 8000 }
    );
  }

  return (
    <section className="page-container py-10">
      <div className="flex flex-col gap-5 border-b border-[var(--border)] pb-7 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--ink)] sm:text-[32px]">
            Cities &amp; near me
          </h1>
          <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
            Browse verified ₹0 in-person and hybrid opportunities by Indian city, or sort by distance from your location.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter cities…"
            aria-label="Filter cities"
            className="h-9 w-48 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={handleLocate}
            disabled={locStatus === 'loading'}
            className="ui-transition ui-press inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locStatus === 'loading'
                ? 'Locating…'
                : userCoords
                  ? 'Sorted by distance'
                  : 'Use my location'}
            </span>
          </button>
        </div>
      </div>

      {locStatus === 'error' && (
        <p className="mt-4 text-[13px] text-[var(--warn)]">
          Could not access your location — pick any city below instead.
        </p>
      )}

      {/* Online shortcut card */}
      <button
        type="button"
        onClick={onSelectOnline}
        className="ui-transition group mt-6 flex w-full items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-left shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] hover:shadow-[var(--card-shadow-hover)] cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-[var(--ink)]">Online &amp; Remote (Pan-India)</p>
            <p className="text-[13px] text-[var(--ink-secondary)]">
              <span className="tabular-nums font-medium">{onlineCount}</span> free opportunities open from anywhere in India
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-[var(--ink-tertiary)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" aria-hidden="true" />
      </button>

      {/* City grid */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {cities.map((city) => (
          <button
            key={city.name}
            type="button"
            onClick={() => onSelectCity(city.name === 'Bengaluru' ? 'Bangalore' : city.name)}
            className="ui-transition group flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-[var(--card-shadow)] hover:border-[var(--border-strong)] hover:shadow-[var(--card-shadow-hover)] cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ink)] group-hover:text-[var(--accent)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />
                <span className="truncate">{city.name}</span>
              </span>
              <span className="tabular-nums rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[12px] font-semibold text-[var(--ink)]">
                {city.total}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-secondary)]">
              {city.hackathons > 0 && (
                <span className="tabular-nums">
                  {city.hackathons} {city.hackathons === 1 ? 'hackathon' : 'hackathons'}
                </span>
              )}
              {city.internships > 0 && (
                <span className="tabular-nums">
                  {city.internships} {city.internships === 1 ? 'internship' : 'internships'}
                </span>
              )}
              {city.other > 0 && <span className="tabular-nums">{city.other} more</span>}
            </div>

            {city.distanceKm !== null && (
              <p className="mt-2 tabular-nums text-[12px] font-medium text-[var(--accent)]">
                ~{city.distanceKm.toLocaleString('en-IN')} km away
              </p>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
