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
      className="ticket-card flex min-w-0 cursor-pointer flex-col overflow-hidden sm:flex-row sm:items-stretch"
      onClick={() => onOpenDetail(d)}
    >
      {/* Left cover strip */}
      <div className="relative h-[144px] w-full shrink-0 overflow-hidden bg-[#101010] sm:h-auto sm:w-[216px] md:w-[236px]">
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
              className="h-20 w-20 rounded-xl border border-[#2f2f2f] bg-white object-contain p-2"
              onError={() => setLogoFailed(true)}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#0f0f0f] px-4">
            <div className="w-full rounded-md border-2 border-[#FFD400] bg-[#141414] px-3 py-2 text-center">
              <p className="line-clamp-2 font-display text-[17px] font-extrabold uppercase leading-tight tracking-wide text-[#FFD400]">
                {d.title}
              </p>
            </div>
          </div>
        )}

        <span
          className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider ${
            d.isUrgent
              ? 'bg-[#FFD400] text-[#0a0a0a]'
              : 'border border-[#333333] bg-[#0a0a0a]/90 text-white'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${d.isUrgent ? 'bg-[#0a0a0a]' : 'bg-[#FFD400]'}`}
            aria-hidden="true"
          />
          {registered ? 'Registered' : d.isUrgent ? 'Closing Soon' : 'Open'}
        </span>
      </div>

      {/* Middle ticket body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between px-4 py-3.5 sm:px-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5 font-mono-num text-[10px] font-semibold uppercase tracking-[0.09em] text-[#8a8a8a]">
              <span className="truncate text-[#FFD400]">{d.platform}</span>
              <span className="text-[#404040]">·</span>
              <span className="truncate">{d.kind} · {d.mode}</span>
              <span className="hidden text-[#404040] md:inline">·</span>
              <span className="hidden text-[#737373] md:inline">NO. {d.serial}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(d.id);
              }}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border cursor-pointer ${
                saved
                  ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]'
                  : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400] hover:text-[#FFD400]'
              }`}
              aria-label={saved ? `Remove ${d.title} from saved` : `Save ${d.title}`}
              aria-pressed={saved}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-[#FFD400] stroke-[#FFD400]' : ''}`} aria-hidden="true" />
            </button>
          </div>

          <h3 className="mt-1.5 line-clamp-2 min-w-0 break-words font-ui text-[17px] font-bold leading-snug text-white">
            {d.title}
          </h3>

          <div className="mt-1.5 flex min-w-0 items-center gap-2">
            {d.logoUrl && !logoFailed ? (
              <img
                src={d.logoUrl}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-4 w-4 shrink-0 rounded-full border border-[#333333] bg-white object-contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FFD400] text-[8px] font-bold uppercase text-[#0a0a0a]">
                {d.source.slice(0, 2)}
              </span>
            )}
            <span className="truncate text-[12px] font-medium text-[#a3a3a3]">{d.organizer}</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#a3a3a3]">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              {d.mode === 'online' ? (
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
              ) : (
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
              )}
              <span className="truncate">{d.mode === 'online' ? 'Online' : `${d.city || d.location}`}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#FFD400]" aria-hidden="true" />
              <span>{d.teamSizeLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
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
      </div>

      {/* Right vertical tear-off boarding stub */}
      <div className="ticket-stub-edge flex shrink-0 items-center justify-between gap-4 bg-[#101010] px-4 py-3 sm:w-[152px] sm:flex-col sm:items-stretch sm:justify-between sm:px-4 sm:py-3.5">
        <div className="flex items-start gap-5 sm:flex-col sm:gap-2">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">
              {d.kind === 'internship' ? 'Stipend' : 'Prize Pool'}
            </p>
            <p className="mt-0.5 font-ui text-[15px] font-bold text-white tabular-nums">{d.prizeShort}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#737373]">Closes</p>
            <p className="mt-0.5 font-display text-[21px] font-extrabold leading-none text-[#FFD400] tabular-nums">
              {d.closeDate}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold text-[#a3a3a3]">{d.closeSub}</p>
          </div>
        </div>
        <div className="w-20 shrink-0 sm:w-full">
          <div className="ticket-barcode-tall" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
});
