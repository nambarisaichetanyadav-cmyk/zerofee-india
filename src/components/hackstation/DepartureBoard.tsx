import type { Destination } from '../../types/hackstation';

interface DepartureBoardProps {
  title?: string;
  subtitle?: string;
  destinations: Destination[];
  onSelect: (d: Destination) => void;
  onViewAll?: () => void;
}

export function DepartureBoard({
  title = 'LIVE DEPARTURES',
  subtitle = 'AUTO-SYNCED DAILY FROM VERIFIED SOURCES',
  destinations,
  onSelect,
  onViewAll,
}: DepartureBoardProps) {
  return (
    <div className="border-2 border-[#111111] bg-[#111111] text-white">
      {/* Board header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#FFD600] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 bg-[#FFD600]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-[18px] font-bold uppercase tracking-wider text-[#FFD600]">
              {title}
            </h2>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#b5b5b5]">
              {subtitle}
            </p>
          </div>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="border border-[#FFD600] px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#FFD600] hover:bg-[#FFD600] hover:text-[#111111] cursor-pointer"
          >
            Full Timetable →
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#333333] text-[10px] font-bold uppercase tracking-[0.14em] text-[#999999]">
              <th className="px-5 py-2.5">CODE</th>
              <th className="px-4 py-2.5">DESTINATION</th>
              <th className="px-4 py-2.5">PLT</th>
              <th className="px-4 py-2.5">MODE</th>
              <th className="px-4 py-2.5">DEPARTS</th>
              <th className="px-5 py-2.5 text-right">STATUS</th>
            </tr>
          </thead>
          <tbody>
            {destinations.map((d) => {
              const urgent = /TODAY|TMRW|IN [12]D/i.test(d.deadlineLabel);
              return (
                <tr
                  key={d.id}
                  onClick={() => onSelect(d)}
                  className="board-row cursor-pointer text-[13px]"
                >
                  <td className="px-5 py-3 font-display font-bold text-[#FFD600] tabular-nums">
                    {d.code}
                  </td>
                  <td className="max-w-[340px] px-4 py-3">
                    <p className="truncate font-semibold text-white">{d.title}</p>
                    <p className="truncate text-[11px] text-[#999999]">{d.organizer}</p>
                  </td>
                  <td className="px-4 py-3 font-display font-semibold text-[#F5F0E5] tabular-nums">
                    {d.platform.replace('PLT ', '')}
                  </td>
                  <td className="px-4 py-3 text-[12px] uppercase text-[#cccccc]">
                    {d.mode}
                  </td>
                  <td className="px-4 py-3 font-display font-bold text-[#FFD600] tabular-nums whitespace-nowrap">
                    {d.deadlineLabel}
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    {!d.isOpen ? (
                      <span className="inline-block border border-[#555555] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#999999]">
                        DEPARTED
                      </span>
                    ) : urgent ? (
                      <span className="inline-block bg-[#D94135] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        FINAL CALL
                      </span>
                    ) : (
                      <span className="inline-block border border-[#FFD600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFD600]">
                        BOARDING
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
