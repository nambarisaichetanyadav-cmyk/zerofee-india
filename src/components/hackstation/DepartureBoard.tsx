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
    <div className="overflow-hidden rounded-xl border border-[#2a2a2a] bg-[#141414] text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#FFD400] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#FFD400]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-[22px] font-bold uppercase tracking-wide text-[#FFD400]">
              {title}
            </h2>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#a9a59c]">
              {subtitle}
            </p>
          </div>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="rounded-md border border-[#FFD400] px-3 py-1.5 font-display text-[13px] font-bold uppercase tracking-wider text-[#FFD400] transition-colors hover:bg-[#FFD400] hover:text-[#181818] cursor-pointer"
          >
            Full Timetable →
          </button>
        )}
      </div>

      {/* Mobile stacked departure rows (zero horizontal scroll clipping) */}
      <div className="divide-y divide-[#242424] md:hidden">
        {destinations.map((d) => {
          const urgent = /TODAY|TMRW|IN [12]D/i.test(d.deadlineLabel);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelect(d)}
              className="flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors hover:bg-[#1f1f1f] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-num text-[11px]">
                  <span className="font-semibold text-[#FFD400]">{d.code}</span>
                  <span className="text-[#525252]">•</span>
                  <span className="text-[#d4d4d4]">P{d.platform.replace('PLT ', '')}</span>
                  <span className="text-[#525252]">•</span>
                  <span className="uppercase text-[#a3a3a3]">{d.mode}</span>
                </div>
                <span
                  className={`inline-block shrink-0 rounded-full px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${
                    urgent ? 'bg-[#C93B2B] text-white' : 'border border-[#FFD400] text-[#FFD400]'
                  }`}
                >
                  {urgent ? 'FINAL CALL' : 'BOARDING'}
                </span>
              </div>
              <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-white">
                {d.title}
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-[#a3a3a3]">{d.organizer}</span>
                <span className="shrink-0 font-display text-[14px] font-bold tracking-wide text-[#FFD400] tabular-nums">
                  {d.deadlineLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop semantic table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <caption className="sr-only">
            {title} — {subtitle}
          </caption>
          <thead>
            <tr className="border-b border-[#2c2c2c] font-mono-num text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8e8a81]">
              <th scope="col" className="px-5 py-2.5">CODE</th>
              <th scope="col" className="px-4 py-2.5">DESTINATION</th>
              <th scope="col" className="px-4 py-2.5">PLT</th>
              <th scope="col" className="px-4 py-2.5">MODE</th>
              <th scope="col" className="px-4 py-2.5">DEPARTS</th>
              <th scope="col" className="px-5 py-2.5 text-right">STATUS</th>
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
                  <td className="px-5 py-3 font-mono-num text-[12px] font-semibold text-[#FFD400]">
                    {d.code}
                  </td>
                  <td className="max-w-[340px] px-4 py-3">
                    <p className="truncate font-semibold text-white">{d.title}</p>
                    <p className="truncate text-[11px] text-[#9b968c]">{d.organizer}</p>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[12px] font-semibold text-[#f5f0e5]">
                    {d.platform.replace('PLT ', '')}
                  </td>
                  <td className="px-4 py-3 text-[12px] uppercase text-[#c7c3ba]">
                    {d.mode}
                  </td>
                  <td className="px-4 py-3 font-display text-[16px] font-bold tracking-wide text-[#FFD400] tabular-nums whitespace-nowrap">
                    {d.deadlineLabel}
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider ${
                        urgent
                          ? 'bg-[#C93B2B] text-white'
                          : 'border border-[#FFD400] text-[#FFD400]'
                      }`}
                    >
                      {urgent ? 'FINAL CALL' : 'BOARDING'}
                    </span>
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
