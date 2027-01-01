import { memo, useState } from 'react';
import { Bookmark, Globe, MapPin, Users } from 'lucide-react';
import type { Destination } from '../../types/hackstation';

interface TicketCardProps {
  destination: Destination;
  saved: boolean;
  registered: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

export const TicketCard = memo(function TicketCard({
  destination: d,
  saved,
  registered,
  onToggleSave,
  onOpenDetail,
}: TicketCardProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const showCover = Boolean(d.bannerUrl && !bannerFailed);
  const showLogoInCover = Boolean(!showCover && d.logoUrl && !logoFailed);

  return (
    <article
      className="ticket-card flex h-full min-w-0 cursor-pointer flex-col overflow-hidden"
      onClick={() => onOpenDetail(d)}
    >
      {/* Top cover: real official banner -> crisp framed logo -> fallback railway plaque */}
      <div className="relative h-[146px] w-full overflow-hidden bg-[#1a1a1a]">
        {showCover ? (
          <img
            src={d.bannerUrl!}
            alt={`${d.title} cover`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
            onError={() => setBannerFailed(true)}
          />
        ) : showLogoInCover ? (
          <div className="flex h-full w-full items-center justify-center bg-[#f2ede0] p-4">
            <img
              src={d.logoUrl!}
              alt={d.organizer}
              loading="lazy"
              decoding="async"
              className="h-24 w-24 rounded-xl border border-[#dfd5c0] bg-white object-contain p-2 shadow-xs"
              onError={() => setLogoFailed(true)}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#181818] px-5">
            <div className="w-full max-w-[88%] rounded-md border-2 border-[#FFD400] bg-[#181818] px-3.5 py-2.5 text-center">
              <p className="line-clamp-2 font-display text-[19px] font-extrabold uppercase leading-tight tracking-wide text-[#FFD400]">
                {d.title}
              </p>
            </div>
          </div>
        )}

        {/* Status pill (top-left) */}
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold uppercase tracking-wider shadow-xs ${
            d.isUrgent
              ? 'bg-[#FFD400] text-[#181818]'
              : 'bg-white/95 text-[#181818]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              d.isUrgent ? 'bg-[#C93B2B]' : 'bg-[#15803D]'
            }`}
            aria-hidden="true"
          />
          {registered ? 'Registered' : d.isUrgent ? 'Closing Soon' : 'Open'}
        </span>

        {/* Square bookmark button (top-right) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(d.id);
          }}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border bg-white/95 shadow-xs cursor-pointer ${
            saved
              ? 'border-[#181818] text-[#181818]'
              : 'border-[#d8d2c5] text-[#444444] hover:border-[#181818] hover:text-[#181818]'
          }`}
          aria-label={saved ? `Remove ${d.title} from saved` : `Save ${d.title}`}
          aria-pressed={saved}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#FFD400] stroke-[#181818]' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#7c766a]">
          <span className="truncate font-mono-num">
            {d.kind} · {d.mode}
          </span>
          <span className="shrink-0 font-mono-num text-[#8e887c]">
            NO. {d.serial}
          </span>
        </div>

        <div className="mt-2 flex min-w-0 items-center gap-2">
          {d.logoUrl && !logoFailed ? (
            <img
              src={d.logoUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-5 w-5 shrink-0 rounded-full border border-[#e4dccb] bg-white object-contain"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#181818] text-[9px] font-bold uppercase text-[#FFD400]">
              {d.source.slice(0, 2)}
            </span>
          )}
          <span className="truncate text-[12px] font-medium text-[#6f6a60]">
            {d.organizer}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 min-w-0 break-words font-ui text-[16px] font-bold leading-snug text-[#181818]">
          {d.title}
        </h3>

        <div className="mt-2.5 flex flex-col gap-1 text-[12px] text-[#5e594f]">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            {d.mode === 'online' ? (
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#8e887c]" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8e887c]" aria-hidden="true" />
            )}
            <span className="truncate">
              {d.mode === 'online' ? 'Online' : `${d.city || d.location} · ${d.mode}`}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
            <Users className="h-3.5 w-3.5 shrink-0 text-[#8e887c]" aria-hidden="true" />
            <span className="truncate">{d.teamSizeLabel}</span>
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {d.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded border border-[#ebe2c8] bg-[#fff7cc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#3d3826]"
            >
              {tag.length > 16 ? `${tag.slice(0, 15)}…` : tag}
            </span>
          ))}
          <span className="rounded border border-[#e4dccb] bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#15803D]">
            FREE
          </span>
        </div>
      </div>

      {/* Perforated ticket stub footer */}
      <div className="ticket-stub-divider mt-auto bg-[#fdfbf7] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-5">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                {d.kind === 'internship' ? 'Stipend' : 'Prize Pool'}
              </p>
              <p className="mt-0.5 truncate font-ui text-[15px] font-bold text-[#181818] tabular-nums">
                {d.prizeShort}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                Closes
              </p>
              <p className="mt-0.5 font-display text-[19px] font-bold leading-none text-[#181818] tabular-nums">
                {d.closeDate}
              </p>
              <p
                className={`mt-0.5 text-[10px] font-semibold ${
                  d.isUrgent ? 'text-[#C93B2B]' : 'text-[#7c766a]'
                }`}
              >
                {d.closeSub}
              </p>
            </div>
          </div>
          <div className="ticket-barcode-tall" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
});
