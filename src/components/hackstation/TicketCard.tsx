import { memo, useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import type { Destination } from '../../types/hackstation';

const PORTAL_MONOGRAM: Record<string, string> = {
  Internshala: 'IN',
  Codeforces: 'CF',
  LeetCode: 'LC',
  CodeChef: 'CC',
  AtCoder: 'AC',
  Arbeitnow: 'AB',
  Remotive: 'RM',
  Devfolio: 'DF',
  HackerEarth: 'HE',
  Unstop: 'UN',
  Devpost: 'DP',
};

interface TicketCardProps {
  destination: Destination;
  saved: boolean;
  registered: boolean;
  priority?: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

export const TicketCard = memo(function TicketCard({
  destination: d,
  saved,
  registered,
  priority = false,
  onToggleSave,
  onOpenDetail,
}: TicketCardProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => {
    setBannerFailed(false);
  }, [d.bannerUrl]);
  useEffect(() => {
    setLogoFailed(false);
  }, [d.logoUrl]);
  const showCover = Boolean(d.bannerUrl && !bannerFailed);
  const showLogoInCover = Boolean(!showCover && d.logoUrl && !logoFailed);
  const pltNum = d.platform.replace('PLT ', '').padStart(2, '0');
  const fullSerial = `Nº. ${d.serial}-0${pltNum}`;
  const portalMark = PORTAL_MONOGRAM[d.source] || 'HS';

  return (
    <article
      className="vintage-ticket flex min-w-0 cursor-pointer flex-col overflow-hidden sm:flex-row sm:items-stretch"
      onClick={() => onOpenDetail(d)}
    >
      {/* Side perforated ticket teeth */}
      <span className="vintage-teeth-l" aria-hidden="true" />
      <span className="vintage-teeth-r" aria-hidden="true" />
      {d.isUrgent && !registered && (
        <span className="hs-hazard-strip-thin pointer-events-none absolute inset-x-0 top-0 z-[2]" aria-hidden="true" />
      )}

      {/* PANEL 1: Left Cover Artwork / Vintage Locomotive Fallback (uniform height across all portals) */}
      <div className="relative h-[168px] w-full shrink-0 overflow-hidden bg-[#101010] p-3 sm:h-[224px] sm:w-[270px] md:w-[300px]">
        <div className="relative h-full w-full overflow-hidden border border-[#2f2f2f] bg-[#141414]">
          {showCover ? (
            <img
              src={d.bannerUrl!}
              alt={`${d.title} cover`}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={() => setBannerFailed(true)}
            />
          ) : showLogoInCover ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#121212] p-4">
              <img
                src={d.logoUrl!}
                alt={d.organizer}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-lg border border-[#2f2f2f] bg-white object-contain p-2"
                onError={() => setLogoFailed(true)}
              />
              <span className="line-clamp-1 font-display text-[13px] font-bold uppercase tracking-widest text-[#FFD400]">
                {d.source}
              </span>
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-between bg-[#121212] px-4 py-4 text-center">
              <div className="flex w-full items-center justify-between font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#8a8a8a]">
                <span>P{pltNum}</span>
                <span className="text-[#FFD400]">{d.kind}</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-[#FFD400] bg-[#0a0a0a] font-display text-[26px] font-extrabold leading-none tracking-wide text-[#FFD400]">
                  {portalMark}
                </div>
                <p className="font-display text-[17px] font-extrabold uppercase leading-none tracking-[0.08em] text-white">
                  {d.source}
                </p>
                <p className="line-clamp-1 max-w-[200px] text-[11px] font-medium text-[#a3a3a3]">
                  {d.organizer}
                </p>
              </div>
              <div className="w-full border-t border-dashed border-[#333333] pt-2 font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#FFD400]">
                ₹0 FREE · VERIFIED
              </div>
            </div>
          )}

        </div>
      </div>

      {/* PANEL 2: Middle Classic Vintage Ticket Ledger */}
      <div className="flex min-w-0 flex-1 flex-col justify-between border-t border-dashed border-[#3d3d3d] px-4 py-3.5 sm:border-t-0 sm:border-l-[1.5px] sm:px-5">
        <div>
          {/* Destination header + bookmark */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 min-w-0 font-display text-[20px] font-extrabold uppercase leading-tight tracking-wide text-white">
              {d.title}
            </h3>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(d.id);
              }}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border cursor-pointer ${
                saved
                  ? 'hs-stamp-pop border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]'
                  : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400] hover:text-[#FFD400]'
              }`}
              aria-label={saved ? `Remove ${d.title} from saved` : `Save ${d.title}`}
              aria-pressed={saved}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-[#FFD400] stroke-[#FFD400]' : ''}`} aria-hidden="true" />
            </button>
          </div>

          {/* Signature inverted Nº. serial strip + unobtrusive status pill (keeps poster art 100% clear) */}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-block bg-[#242424] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold tracking-[0.12em] text-[#FFD400]">
              {fullSerial}
            </span>
            <span
              className={`inline-flex items-center rounded px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${
                registered
                  ? 'bg-white text-[#0a0a0a]'
                  : d.isUrgent
                    ? 'bg-[#FFD400] text-[#0a0a0a]'
                    : 'border border-[#333333] bg-[#141414] text-[#d4d4d4]'
              }`}
            >
              {registered ? 'Registered' : d.isUrgent ? 'Final Call' : 'Open'}
            </span>
          </div>

          {/* Zone / Platform BIG stamp + Mode / Organizer */}
          <div className="mt-2.5 flex items-end gap-5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
                Platform
              </p>
              <p className="font-display text-[32px] font-extrabold leading-none text-white tabular-nums">
                P{pltNum}
              </p>
            </div>
            <div className="min-w-0 pb-0.5">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
                {d.mode} · {d.mode === 'online' ? 'Remote' : d.city || d.location}
              </p>
              <p className="truncate font-ui text-[14px] font-semibold text-[#FFD400]">
                {d.organizer}
              </p>
            </div>
          </div>

          {/* Classic 2×2 Ruled Vintage Ledger Grid (Seat | Date / Wagon | Time) */}
          <div className="mt-2.5 grid grid-cols-2 border border-[#3a3a3a] font-mono-num text-[11px]">
            <div className="flex items-center justify-between gap-2 border-b border-r border-[#3a3a3a] px-2.5 py-1">
              <span className="text-[9px] uppercase text-[#8a8a8a]">Team</span>
              <span className="truncate font-semibold text-white">{d.teamSizeLabel.replace(' members', '')}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-[#3a3a3a] px-2.5 py-1">
              <span className="text-[9px] uppercase text-[#8a8a8a]">Closes</span>
              <span className="truncate font-bold text-[#FFD400]">{d.closeDate}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-r border-[#3a3a3a] px-2.5 py-1">
              <span className="text-[9px] uppercase text-[#8a8a8a]">{d.kind === 'internship' ? 'Stipend' : 'Prize'}</span>
              <span className="truncate font-semibold text-white">{d.prizeShort}</span>
            </div>
            <div className="flex items-center justify-between gap-2 px-2.5 py-1">
              <span className="text-[9px] uppercase text-[#8a8a8a]">Portal</span>
              <span className="truncate font-semibold text-[#d4d4d4]">{d.source}</span>
            </div>
          </div>
        </div>

        {/* Bottom Fare line */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#a3a3a3]">
              Entry Fare:
            </span>
            <span className="font-mono-num text-[13px] font-bold text-[#FFD400]">
              ₹0 FREE
            </span>
          </div>
          <span className="text-[10px] font-bold italic uppercase tracking-wider text-[#d4d4d4]">
            {d.kind} single ticket · {d.closeSub}
          </span>
        </div>
      </div>

      {/* PANEL 3: Right Narrow Vertical Control Stub (Yellow Accent Band like reference!) */}
      <div className="vintage-stub-wrap flex shrink-0 items-center justify-center bg-[#161616] px-4 py-2.5 sm:w-[96px] sm:flex-col sm:px-3 sm:py-3">
        <div className="flex w-full items-center justify-between gap-2 bg-[#FFD400] px-3 py-1.5 text-[#0a0a0a] sm:h-full sm:flex-col sm:justify-center sm:gap-2 sm:px-1.5 sm:py-3">
          <span className="vintage-vertical-text font-display text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#0a0a0a] sm:text-[13px]">
            FREE · BOARD · PASS
          </span>
          <span className="vintage-vertical-text border border-[#0a0a0a] px-1.5 py-0.5 font-mono-num text-[9px] font-bold tracking-wider text-[#0a0a0a] sm:px-0.5 sm:py-1.5">
            {d.serial}
          </span>
        </div>
      </div>
    </article>
  );
});
