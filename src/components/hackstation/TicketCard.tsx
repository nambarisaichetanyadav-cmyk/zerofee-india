import { Bookmark, MapPin, Globe, Users, Trophy } from 'lucide-react';
import type { Destination } from '../../types/hackstation';

interface TicketCardProps {
  destination: Destination;
  saved: boolean;
  registered: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

export function TicketCard({
  destination: d,
  saved,
  registered,
  onToggleSave,
  onOpenDetail,
}: TicketCardProps) {
  const isUrgent = /TODAY|TMRW|IN [12]D/i.test(d.deadlineLabel);

  return (
    <article className="flex h-full flex-col border-2 border-[#111111] bg-white">
      {/* Top railway ticket header strip */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#111111] bg-[#111111] px-3.5 py-2 text-white">
        <div className="flex items-center gap-2">
          <span className="bg-[#FFD600] px-1.5 py-0.5 font-display text-[11px] font-bold text-[#111111] tabular-nums">
            {d.platform}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F5F0E5] tabular-nums">
            {d.code}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              d.isFree
                ? 'bg-[#1c7c4a] text-white'
                : 'bg-[#444444] text-[#FFD600]'
            }`}
          >
            {d.feeLabel}
          </span>
          <button
            type="button"
            onClick={() => onToggleSave(d.id)}
            className={`flex h-6 w-6 items-center justify-center cursor-pointer ${
              saved ? 'text-[#FFD600]' : 'text-[#aaaaaa] hover:text-white'
            }`}
            aria-label={saved ? `Remove ${d.title} from saved` : `Save ${d.title}`}
            aria-pressed={saved}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Optional subtle banner bar (clean crop) */}
      {d.bannerUrl && (
        <div className="h-24 w-full overflow-hidden border-b-2 border-[#111111] bg-[#eae3d3]">
          <img
            src={d.bannerUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Main ticket body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
          <span>{d.kind}</span>
          <span>{d.source}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(d)}
          className="mt-1.5 line-clamp-2 text-left font-display text-[17px] font-bold leading-tight text-[#111111] hover:underline cursor-pointer"
        >
          {d.title}
        </button>
        <p className="mt-1 truncate text-[12px] text-[#666666]" title={d.organizer}>
          {d.organizer}
        </p>

        {/* Horizontal Route Line */}
        <div className="my-4">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#555555]">
            <span className="inline-flex items-center gap-1">
              {d.mode === 'online' ? (
                <Globe className="h-3 w-3" aria-hidden="true" />
              ) : (
                <MapPin className="h-3 w-3" aria-hidden="true" />
              )}
              {d.mode}
            </span>
            <span className={isUrgent ? 'text-[#D94135]' : 'text-[#111111]'}>
              DEPARTS {d.deadlineLabel}
            </span>
          </div>
          <div className="route-line mt-1.5" aria-hidden="true">
            <span className="route-dot" />
            <span className="route-track" />
            <span
              className="route-dot"
              style={{ backgroundColor: isUrgent ? '#D94135' : '#111111' }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#555555]">
            <span className="truncate">{d.mode === 'online' ? 'Remote' : d.city || d.location}</span>
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Users className="h-3 w-3" aria-hidden="true" />
              {d.teamSizeLabel}
            </span>
          </div>
        </div>

        {/* Prize & Tags */}
        {d.prizeLabel && (
          <p className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#111111] tabular-nums">
            <Trophy className="h-3.5 w-3.5 shrink-0 text-[#111111]" aria-hidden="true" />
            <span className="truncate">{d.prizeLabel}</span>
          </p>
        )}

        <div className="flex flex-wrap gap-1">
          {d.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="border border-[#c8c0af] bg-[#F5F0E5] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#111111]"
            >
              {tag}
            </span>
          ))}
          {registered && (
            <span className="border border-[#1c7c4a] bg-[#1c7c4a] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              TICKET BOOKED
            </span>
          )}
        </div>
      </div>

      {/* Perforated stub footer */}
      <div className="ticket-perf mt-auto bg-[#faf7f0] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="barcode-strip" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => onOpenDetail(d)}
            className="rail-btn-primary shrink-0 px-3.5 py-2 text-[12px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
          >
            View Ticket
          </button>
        </div>
      </div>
    </article>
  );
}
