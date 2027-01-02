import { useMemo, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import {
  QUICK_CITIES,
  findNearbyDestinations,
  formatDistanceBadge,
  loadSavedLocation,
  makeCityLocation,
  requestBrowserLocation,
  saveLocation,
  type GeoPoint,
} from '../../lib/geo';
import type { Destination } from '../../types/hackstation';
import { TicketCard } from './TicketCard';

interface NearbySectionProps {
  destinations: Destination[];
  savedIds: Set<string>;
  registeredIds: Set<string>;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

type NearbyTab = 'all' | 'hackathon' | 'internship' | 'quiz' | 'competition';

const RADIUS_OPTIONS = [100, 250, 500];

export function NearbySection({
  destinations,
  savedIds,
  registeredIds,
  onToggleSave,
  onOpenDetail,
}: NearbySectionProps) {
  const [userLoc, setUserLoc] = useState<GeoPoint | null>(() => loadSavedLocation());
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(250);
  const [tab, setTab] = useState<NearbyTab>('all');

  const inPersonTotal = useMemo(
    () => destinations.filter((d) => d.mode !== 'online' && d.isFree && d.isOpen).length,
    [destinations]
  );

  // Popular city counts for quick-pick chips when no location is selected yet
  const topCityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of destinations) {
      if (d.mode === 'online' || !d.isFree || !d.isOpen || !d.city) continue;
      const c = d.city.trim();
      if (c === 'New Delhi') {
        map.set('Delhi', (map.get('Delhi') || 0) + 1);
      } else {
        map.set(c, (map.get(c) || 0) + 1);
      }
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [destinations]);

  const allNearby = useMemo(
    () => (userLoc ? findNearbyDestinations(destinations, userLoc, radiusKm) : []),
    [destinations, userLoc, radiusKm]
  );

  const counts = useMemo(() => {
    const c = { all: allNearby.length, hackathon: 0, internship: 0, quiz: 0, competition: 0 };
    for (const item of allNearby) {
      const k = item.destination.kind;
      if (k === 'hackathon') c.hackathon++;
      else if (k === 'internship') c.internship++;
      else if (k === 'quiz') c.quiz++;
      else if (k === 'competition') c.competition++;
    }
    return c;
  }, [allNearby]);

  const visibleMatches = useMemo(() => {
    if (tab === 'all') return allNearby.slice(0, 4);
    return allNearby.filter((m) => m.destination.kind === tab).slice(0, 4);
  }, [allNearby, tab]);

  async function handleDetectGps() {
    setDetecting(true);
    setGeoError(null);
    try {
      const pt = await requestBrowserLocation();
      setUserLoc(pt);
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : 'Could not access location.');
    } finally {
      setDetecting(false);
    }
  }

  function handleSelectCity(cityName: string) {
    setGeoError(null);
    if (!cityName) {
      setUserLoc(null);
      saveLocation(null);
      return;
    }
    const pt = makeCityLocation(cityName);
    if (pt) {
      setUserLoc(pt);
      saveLocation(pt);
    }
  }

  return (
    <section className="station-container mt-14">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="platform-badge">4</span>
            <div className="leading-none">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#737373]">Platform</p>
              <p className="font-display text-[13px] font-bold uppercase tracking-wider text-[#FFD400]">Near You</p>
            </div>
          </div>
          <h2 className="mt-2 font-display text-[32px] font-extrabold uppercase leading-none tracking-tight text-white sm:text-[38px]">
            Nearby Hackathons, Internships &amp; Quizzes
          </h2>
          <p className="mt-1 text-[13px] text-[#a3a3a3]">
            {inPersonTotal} verified ₹0 in-person &amp; hybrid events from trusted portals. Use GPS or pick your city.
          </p>
        </div>
      </div>

      {/* Controls bar */}
      <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={detecting}
            className="rail-btn-primary h-10 gap-2 px-4 text-[12px] uppercase tracking-wider disabled:opacity-60 cursor-pointer"
          >
            {detecting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{detecting ? 'Locating…' : 'Use My Location'}</span>
          </button>

          <select
            aria-label="Choose your city"
            value={userLoc?.source === 'city' ? userLoc.label : ''}
            onChange={(e) => handleSelectCity(e.target.value)}
            className="h-10 rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 py-0 text-[13px] font-medium leading-10 text-white focus:border-[#FFD400] focus:outline-none"
          >
            <option value="">{userLoc?.source === 'gps' ? `Near ${userLoc.label} (GPS)` : 'Pick a city…'}</option>
            {QUICK_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-[#2a2a2a] bg-[#0e0e0e] p-1">
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`rounded-md px-2.5 py-1 font-mono-num text-[11px] font-bold transition-colors cursor-pointer ${
                  radiusKm === r ? 'bg-[#FFD400] text-[#0a0a0a]' : 'text-[#a3a3a3] hover:text-white'
                }`}
              >
                {r} km
              </button>
            ))}
          </div>

          {userLoc?.source === 'gps' && (
            <button
              type="button"
              onClick={() => handleSelectCity('')}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-[#333333] px-3 py-1.5 text-[11px] font-semibold text-[#d4d4d4] hover:border-[#FFD400] hover:text-[#FFD400] cursor-pointer"
            >
              <MapPin className="h-3 w-3 text-[#FFD400]" aria-hidden="true" />
              <span>{userLoc.label} (GPS)</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        {geoError && (
          <p className="mt-3 rounded-lg border border-[#FFD400]/40 bg-[#FFD400]/10 px-3 py-2 text-[12px] text-[#FFD400]">
            {geoError}
          </p>
        )}

        {!userLoc ? (
          <div className="mt-4 border-t border-[#242424] pt-4">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
              Top active Indian hubs right now
            </p>
            <div className="flex flex-wrap gap-2">
              {topCityCounts.map(([city, count]) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleSelectCity(city)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#303030] bg-[#1a1a1a] px-3 py-1.5 text-[12px] font-semibold text-white hover:border-[#FFD400] hover:text-[#FFD400] cursor-pointer transition-colors"
                >
                  <MapPin className="h-3 w-3 text-[#FFD400]" aria-hidden="true" />
                  <span>{city}</span>
                  <span className="rounded bg-[#FFD400] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#0a0a0a]">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Category tabs for nearby matches (single scrollable row on mobile) */}
            <div className="thin-scroll mt-4 flex flex-nowrap gap-1.5 overflow-x-auto border-t border-[#242424] pb-1 pt-4 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {(
                [
                  ['all', 'All Nearby', counts.all],
                  ['hackathon', 'Hackathons', counts.hackathon],
                  ['internship', 'Internships', counts.internship],
                  ['quiz', 'Quizzes', counts.quiz],
                  ['competition', 'Competitions', counts.competition],
                ] as [NearbyTab, string, number][]
              ).map(([id, label, count]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 font-display text-[12px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    tab === id
                      ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]'
                      : 'border-[#303030] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] ${
                      tab === id ? 'bg-[#0a0a0a] text-[#FFD400]' : 'bg-[#262626] text-[#a3a3a3]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>

            {visibleMatches.length === 0 ? (
              <div className="mt-4 rounded-lg border border-[#2a2a2a] bg-[#0e0e0e] p-6 text-center">
                <p className="font-display text-[18px] font-bold uppercase text-white">
                  No ₹0 {tab === 'all' ? 'in-person events' : `${tab}s`} within {radiusKm} km of {userLoc.label}
                </p>
                <p className="mt-1 text-[12px] text-[#a3a3a3]">
                  Try expanding the radius to 500 km or check online listings across India.
                </p>
                {radiusKm < 500 && (
                  <button
                    type="button"
                    onClick={() => setRadiusKm(500)}
                    className="rail-btn-ghost mt-3 h-9 px-4 text-[12px] uppercase cursor-pointer"
                  >
                    Expand to 500 km
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-3.5">
                {visibleMatches.map(({ destination: d, distanceKm, cityLabel }) => (
                  <div key={d.id} className="space-y-1">
                    <div className="flex items-center gap-2 px-1 font-mono-num text-[11px] font-semibold text-[#FFD400]">
                      <Navigation className="h-3 w-3" aria-hidden="true" />
                      <span>{formatDistanceBadge(distanceKm)}</span>
                      <span className="text-[#525252]">·</span>
                      <span className="text-[#a3a3a3]">
                        {cityLabel} · {d.source}
                      </span>
                    </div>
                    <TicketCard
                      destination={d}
                      saved={savedIds.has(d.id)}
                      registered={registeredIds.has(d.id)}
                      onToggleSave={onToggleSave}
                      onOpenDetail={onOpenDetail}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
