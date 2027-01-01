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
      {/* Top cover: real official banner -> crisp framed logo -> yellow signboard plaque */}
      <div className="relative h-[146px] w-full overflow-hidden bg-[#101010]">
        {showCover ? (
          <img
            src={d.bannerUrl!}
            alt={`${d.title} cover`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setBannerFailed(true)}
          />
        ) : showLogoInCover ? (
          <div className="flex h-full w-full items-center justify-center bg-[#181818] p-4">
            <img
              src={d.logoUrl!}
              alt={d.organizer}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-24 w-24 rounded-xl border border-[#2f2f2f] bg-white object-contain p-2"
              onError={() => setLogoFailed(true)}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#0f0f0f] px-5">
            <div className="w-full max-w-[88%] rounded-md border-2 border-[#FFD400] bg-[#141414] px-3.5 py-2.5 text-center">
              <p className="line-clamp-2 font-display text-[19px] font-extrabold uppercase leading-tight tracking-wide text-[#FFD400]">
                {d.title}
              </p>
            </div>
          </div>
        )}

        {/* Status pill (top-left) */}
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold uppercase tracking-wider ${
            d.isUrgent
              ? 'bg-[#FFD400] text-[#0a0a0a]'
              : 'border border-[#333333] bg-[#0a0a0a]/90 text-white'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              d.isUrgent ? 'bg-[#0a0a0a]' : 'bg-[#FFD400]'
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
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border bg-[#0a0a0a]/90 cursor-pointer ${
            saved
              ? 'border-[#FFD400] text-[#FFD400]'
              : 'border-[#333333] text-white hover:border-[#FFD400] hover:text-[#FFD400]'
          }`}
          aria-label={saved ? `Remove ${d.title} from saved` : `Save ${d.title}`}
          aria-pressed={saved}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#FFD400] stroke-[#FFD400]' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#8a8a8a]">
          <span className="truncate font-mono-num">
            {d.kind} · {d.mode}
          </span>
          <span className="shrink-0 font-mono-num text-[#737373]">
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
              referrerPolicy="no-referrer"
              className="h-5 w-5 shrink-0 rounded-full border border-[#333333] bg-white object-contain"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFD400] text-[9px] font-bold uppercase text-[#0a0a0a]">
              {d.source.slice(0, 2)}
            </span>
          )}
          <span className="truncate text-[12px] font-medium text-[#a3a3a3]">
            {d.organizer}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 min-w-0 break-words font-ui text-[16px] font-bold leading-snug text-white">
          {d.title}
        </h3>

        <div className="mt-2.5 flex flex-col gap-1 text-[12px] text-[#a3a3a3]">
          <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
            {d.mode === 'online' ? (
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
            )}
            <span className="truncate">
              {d.mode === 'online' ? 'Online' : `${d.city || d.location} · ${d.mode}`}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 truncate tabular-nums">
            <Users className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
            <span className="truncate">{d.teamSizeLabel}</span>
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {d.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded border border-[#303030] bg-[#1c1c1c] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#e5e5e5]"
            >
              {tag.length > 16 ? `${tag.slice(0, 15)}…` : tag}
            </span>
          ))}
          <span className="rounded border border-[#FFD400]/60 bg-[#FFD400]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#FFD400]">
            FREE
          </span>
        </div>
      </div>

      {/* Dark perforated ticket stub footer */}
      <div className="ticket-stub-divider mt-auto bg-[#101010] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-5">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">
                {d.kind === 'internship' ? 'Stipend' : 'Prize Pool'}
              </p>
              <p className="mt-0.5 truncate font-ui text-[15px] font-bold text-white tabular-nums">
                {d.prizeShort}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">
                Closes
              </p>
              <p className="mt-0.5 font-display text-[19px] font-bold leading-none text-[#FFD400] tabular-nums">
                {d.closeDate}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-[#a3a3a3]">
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
