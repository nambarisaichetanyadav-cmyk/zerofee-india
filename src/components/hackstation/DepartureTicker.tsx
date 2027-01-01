import { memo, useMemo } from 'react';
import type { Destination } from '../../types/hackstation';

interface DepartureTickerProps {
  destinations: Destination[];
  onSelect: (d: Destination) => void;
}

export const DepartureTicker = memo(function DepartureTicker({
  destinations,
  onSelect,
}: DepartureTickerProps) {
  const items = useMemo(() => {
    const urgent = destinations.filter((d) => d.isOpen && d.isHackathon).slice(0, 10);
    return urgent.length > 0 ? urgent : destinations.slice(0, 8);
  }, [destinations]);

  if (items.length === 0) return null;

  const doubled = [...items, ...items];

  return (
    <div
      className="hs-ticker-wrap relative overflow-hidden border-b border-[#222222] bg-[#0f0f0f]"
      aria-label="Live departing hackathons ticker"
    >
      <div className="flex items-stretch">
        <div className="z-10 flex shrink-0 items-center gap-1.5 border-r border-[#262626] bg-[#FFD400] px-3 py-1.5 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0a0a0a]">
          <span className="hs-signal-lamp h-1.5 w-1.5 rounded-full bg-[#0a0a0a]" aria-hidden="true" />
          <span>Live</span>
        </div>
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="hs-ticker-track items-center py-1.5">
            {doubled.map((d, idx) => (
              <button
                key={`${d.id}-${idx}`}
                type="button"
                onClick={() => onSelect(d)}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-4 font-mono-num text-[11px] text-[#d4d4d4] transition-colors hover:text-[#FFD400] cursor-pointer"
              >
                <span className="text-[#FFD400] font-bold">
                  P{d.platform.replace('PLT ', '').padStart(2, '0')}
                </span>
                <span className="max-w-[220px] truncate font-ui text-[12px] font-semibold text-white">
                  {d.title}
                </span>
                <span className={d.isUrgent ? 'text-[#FFD400] font-bold' : 'text-[#8a8a8a]'}>
                  {d.closeDate}
                </span>
                <span className="text-[#404040]" aria-hidden="true">•</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
