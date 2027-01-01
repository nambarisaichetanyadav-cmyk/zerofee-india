import { Bookmark, Globe, MapPin, Users } from 'lucide-react';
import type { Destination } from '../../types/hackstation';

interface TicketCardProps {
  destination: Destination;
  saved: boolean;
  registered: boolean;
  onToggleSave: (id: string) => void;
  onOpenDetail: (d: Destination) => void;
}

function shortSerial(code: string, id: string): string {
  const digits = id.replace(/\D/g, '').slice(-6);
  if (digits.length >= 4) return digits.padStart(6, '0');
  return code.replace('HS-', '100');
}

function compactPrize(prize: string | null): string {
  if (!prize) return 'See page';
  const cleaned = prize.replace(/\s*(pool|prizes?)\s*$/i, '').trim();
  const inr = cleaned.match(/₹\s*([\d,]+)/);
  if (inr) {
    const n = Number(inr[1].replace(/,/g, ''));
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
    if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return `₹${n}`;
  }
  const usd = cleaned.match(/\$\s*([\d,]+)/);
  if (usd) {
    const n = Number(usd[1].replace(/,/g, ''));
    if (n >= 1000) return `$${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return `$${n}`;
  }
  return cleaned.length > 14 ? `${cleaned.slice(0, 12)}…` : cleaned;
}

function parseDeadlineParts(iso: string | null, fallback: string): { date: string; sub: string; urgent: boolean } {
  if (!iso) {
    return { date: fallback.replace(/^(TODAY|TMRW)\s*·\s*/i, '').slice(0, 10) || 'OPEN', sub: 'Open now', urgent: false };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: 'OPEN', sub: fallback.slice(0, 16), urgent: false };
  }
  const dateStr = d
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
    .toUpperCase();
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000);
  if (diffDays <= 0) return { date: dateStr, sub: 'today', urgent: true };
  if (diffDays === 1) return { date: dateStr, sub: 'tomorrow', urgent: true };
  if (diffDays <= 7) return { date: dateStr, sub: `in ${diffDays} days`, urgent: true };
  return { date: dateStr, sub: `in ${diffDays} days`, urgent: false };
}

export function TicketCard({
  destination: d,
  saved,
  registered,
  onToggleSave,
  onOpenDetail,
}: TicketCardProps) {
  const dl = parseDeadlineParts(d.deadlineIso, d.deadlineLabel);
  const prizeText = compactPrize(d.prizeLabel);
  const serial = shortSerial(d.code, d.id);
  const isDevpostBanner = Boolean(d.bannerUrl && /cloudfront\.net.*challenge_thumbnails/i.test(d.bannerUrl));

  return (
    <article
      className="ticket-card flex h-full min-w-0 cursor-pointer flex-col overflow-hidden"
      onClick={() => onOpenDetail(d)}
    >
      {/* Top railway banner OR iconic dark signboard fallback */}
      <div className="relative h-[136px] w-full overflow-hidden bg-[#1a1a1a]">
        {isDevpostBanner && d.bannerUrl ? (
          <img
            src={d.bannerUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#181818] px-5">
            <div className="w-full max-w-[88%] rounded-md border-2 border-[#FFD400] bg-[#181818] px-3.5 py-2.5 text-center shadow-[0_0_0_3px_rgba(255,212,0,0.12)]">
              <p className="line-clamp-2 font-display text-[19px] font-extrabold uppercase leading-tight tracking-wide text-[#FFD400]">
                {d.title}
              </p>
            </div>
          </div>
        )}

        {/* Status pill (top-left) */}
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold uppercase tracking-wider shadow-sm ${
            dl.urgent
              ? 'bg-[#FFD400] text-[#181818]'
              : 'bg-white text-[#181818]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              dl.urgent ? 'bg-[#C93B2B]' : 'bg-[#15803D]'
            }`}
            aria-hidden="true"
          />
          {registered ? 'Registered' : dl.urgent ? 'Closing Soon' : 'Open'}
        </span>

        {/* Square bookmark button (top-right) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(d.id);
          }}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border bg-white shadow-sm transition-colors cursor-pointer ${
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
        {/* Micro-header with serial number */}
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#7c766a]">
          <span className="truncate font-mono-num">
            {d.kind} · {d.mode}
          </span>
          <span className="shrink-0 font-mono-num text-[#8e887c]">
            NO. {serial}
          </span>
        </div>

        {/* Organizer row with crisp mini logo */}
        <div className="mt-2 flex min-w-0 items-center gap-2">
          {d.bannerUrl && !isDevpostBanner ? (
            <img
              src={d.bannerUrl}
              alt=""
              loading="lazy"
              className="h-5 w-5 shrink-0 rounded-full border border-[#e4dccb] bg-white object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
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

        {/* Title */}
        <h3 className="mt-1.5 line-clamp-2 min-w-0 break-words font-ui text-[16px] font-bold leading-snug text-[#181818]">
          {d.title}
        </h3>

        {/* Meta lines */}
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

        {/* Soft pill tags */}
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

      {/* Perforated ticket stub footer with tall right barcode */}
      <div className="ticket-stub-divider mt-auto bg-[#fdfbf7] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-5">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                {d.kind === 'internship' ? 'Stipend' : 'Prize Pool'}
              </p>
              <p className="mt-0.5 truncate font-ui text-[15px] font-bold text-[#181818] tabular-nums">
                {prizeText}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">
                Closes
              </p>
              <p className="mt-0.5 font-display text-[19px] font-bold leading-none text-[#181818] tabular-nums">
                {dl.date}
              </p>
              <p
                className={`mt-0.5 text-[10px] font-semibold ${
                  dl.urgent ? 'text-[#C93B2B]' : 'text-[#7c766a]'
                }`}
              >
                {dl.sub}
              </p>
            </div>
          </div>
          <div className="ticket-barcode-tall" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}
