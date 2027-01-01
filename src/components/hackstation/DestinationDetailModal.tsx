import { useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Download,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { buildGoogleCalendarUrl, buildWhatsAppShareUrl, downloadIcsFile } from '../../lib/calendar';
import type { Opportunity, SourcePlatform } from '../../types';
import type { Destination } from '../../types/hackstation';

function toOpportunity(d: Destination): Opportunity {
  return {
    id: d.id,
    title: d.title,
    organizer: d.organizer,
    category: d.isHackathon ? 'hackathon' : d.kind === 'quiz' ? 'quiz' : d.kind === 'internship' ? 'internship' : 'competition',
    mode: d.mode,
    location: d.location,
    city: d.city,
    state: null,
    country: 'India',
    source: (d.source === 'Community Submission' ? 'Official Portal' : d.source) as SourcePlatform,
    url: d.url,
    logoUrl: d.bannerUrl,
    entryFee: 0,
    feeVerifiedNote: d.feeLabel,
    rewardLabel: d.prizeLabel,
    rewardValueNumeric: d.prizeNumeric,
    rewardKind: d.prizeNumeric > 0 ? 'prize' : 'unknown',
    deadlineIso: d.deadlineIso,
    deadlineLabel: d.deadlineLabel,
    startsAtIso: d.startsAtIso,
    teamSizeLabel: d.teamSizeLabel,
    eligibility: d.eligibility,
    tags: d.tags,
    participantsCount: d.participantsCount,
    description: d.description,
    syncedAtIso: d.syncedAtIso,
  };
}

interface DestinationDetailModalProps {
  destination: Destination | null;
  saved: boolean;
  registered: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onToggleRegistered: (id: string) => void;
  onFindCrew: (d: Destination) => void;
}

export function DestinationDetailModal({
  destination: d,
  saved,
  registered,
  onClose,
  onToggleSave,
  onToggleRegistered,
  onFindCrew,
}: DestinationDetailModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!d) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [d, onClose]);

  if (!d) return null;

  const opp = toOpportunity(d);
  const gcalUrl = buildGoogleCalendarUrl(opp);
  const waUrl = buildWhatsAppShareUrl(opp, true);
  const closeDate = d.deadlineIso
    ? new Date(d.deadlineIso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase()
    : 'OPEN';
  const startDate = d.startsAtIso
    ? new Date(d.startsAtIso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase()
    : 'LIVE';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-5 isolate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      <div className="fixed inset-0 bg-black/75" onClick={onClose} aria-hidden="true" />
      <div className="relative z-20 flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#e4dccb] bg-[#F5F0E5] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#e4dccb] bg-[#181818] px-5 py-3 text-white">
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-wider text-[#d4d0c6]">
            <span className="rounded bg-[#FFD400] px-1.5 py-0.5 font-bold text-[#181818]">{d.platform}</span>
            <span>{d.code}</span>
            <span className="text-[#7c766a]">•</span>
            <span>{d.source}</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#444] text-white hover:border-[#FFD400] hover:text-[#FFD400] cursor-pointer"
            aria-label="Close ticket details"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 thin-scroll sm:p-6">
          {/* Hero Boarding Pass */}
          <div className="overflow-hidden rounded-xl border border-[#e4dccb] bg-white shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="flex min-h-[180px] items-center justify-center overflow-hidden bg-[#181818] md:col-span-5">
                {d.bannerUrl ? (
                  <img
                    src={d.bannerUrl}
                    alt={`${d.title} cover`}
                    className="h-full w-full object-cover"
                  />
                ) : d.logoUrl ? (
                  <div className="flex h-full w-full items-center justify-center bg-[#f2ede0] p-6">
                    <img
                      src={d.logoUrl}
                      alt={d.organizer}
                      className="h-28 w-28 rounded-xl border border-[#dfd5c0] bg-white object-contain p-2 shadow-xs"
                    />
                  </div>
                ) : (
                  <div className="w-full px-6">
                    <div className="rounded-md border-2 border-[#FFD400] px-4 py-3 text-center">
                      <p className="font-display text-[22px] font-extrabold uppercase leading-tight text-[#FFD400]">
                        {d.title}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="p-5 md:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff6c2] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#181818]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                  {d.kind} · ₹0 Free Entry
                </span>
                <h2
                  id="ticket-detail-title"
                  className="mt-2 font-display text-[28px] font-extrabold uppercase leading-[0.98] text-[#181818] sm:text-[34px]"
                >
                  {d.title}
                </h2>
                <p className="mt-1.5 text-[13px] font-medium text-[#6f6a60]">by {d.organizer}</p>
              </div>
            </div>

            {/* 4-column tear-off stub */}
            <div className="ticket-stub-divider flex flex-wrap items-center justify-between gap-4 bg-[#fdfbf7] px-5 py-4">
              <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">Board By</p>
                  <p className="mt-0.5 font-display text-[22px] font-extrabold leading-none text-[#181818] tabular-nums">{closeDate}</p>
                  <p className="text-[11px] text-[#6f6a60]">{d.deadlineLabel}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">Journey</p>
                  <p className="mt-0.5 font-display text-[22px] font-extrabold leading-none text-[#181818] tabular-nums">{startDate}</p>
                  <p className="text-[11px] text-[#6f6a60] uppercase">{d.mode}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">City</p>
                  <p className="mt-0.5 font-display text-[22px] font-extrabold uppercase leading-none text-[#181818]">
                    {d.mode === 'online' ? 'ONLINE' : (d.city || 'INDIA').slice(0, 12)}
                  </p>
                  <p className="text-[11px] text-[#6f6a60]">{d.mode === 'online' ? 'Join from anywhere' : d.location}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8e887c]">Fare</p>
                  <p className="mt-0.5 font-display text-[22px] font-extrabold leading-none text-[#15803D]">FREE</p>
                  <p className="text-[11px] text-[#6f6a60]">₹0 entry fee</p>
                </div>
              </div>
              <div className="ticket-barcode-tall hidden sm:block" aria-hidden="true" />
            </div>
          </div>

          {/* 2-Column Content + Sticky Registration Sidebar */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {/* 6-cell meta grid */}
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#e4dccb] bg-white sm:grid-cols-3 divide-x divide-y divide-[#efe9dc]">
                {[
                  { icon: Calendar, label: 'When', value: closeDate },
                  { icon: MapPin, label: 'Where', value: d.mode === 'online' ? 'Online' : d.city || d.location },
                  { icon: Users, label: 'Team', value: d.teamSizeLabel },
                  { icon: Ticket, label: 'Entry Fee', value: 'Free (₹0)' },
                  { icon: Trophy, label: 'Prize Pool', value: d.prizeLabel || 'On official page' },
                  { icon: ShieldCheck, label: 'Who can join', value: d.eligibility[0] || 'Students' },
                ].map((cell) => (
                  <div key={cell.label} className="p-3.5">
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8e887c]">
                      <cell.icon className="h-3 w-3" aria-hidden="true" /> {cell.label}
                    </p>
                    <p className="mt-1 truncate text-[13px] font-semibold text-[#181818]">{cell.value}</p>
                  </div>
                ))}
              </div>

              {/* About */}
              <div className="rounded-xl border border-[#e4dccb] bg-white p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#181818]">
                  About This {d.kind}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#4f4b42]">{d.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {d.tags.map((t) => (
                    <span key={t} className="rounded border border-[#ebe2c8] bg-[#fff7cc] px-2 py-0.5 text-[11px] font-semibold text-[#3d3826]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Vertical Railway Route Timeline */}
              <div className="rounded-xl border border-[#e4dccb] bg-white p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#181818]">
                  Route
                </h3>
                <div className="relative mt-4 space-y-5 pl-7">
                  <span className="absolute bottom-2 left-[7px] top-2 border-l-2 border-dashed border-[#c9bfa9]" aria-hidden="true" />
                  {d.schedule.map((s) => (
                    <div key={s.stage} className="relative">
                      <span className="absolute -left-7 top-1 h-4 w-4 rounded-full border-[3px] border-[#181818] bg-[#FFD400]" aria-hidden="true" />
                      <p className="font-display text-[17px] font-bold uppercase tracking-wide text-[#181818]">
                        {s.stage}
                      </p>
                      <p className="text-[13px] text-[#6f6a60]">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Answers */}
              <div className="rounded-xl border border-[#e4dccb] bg-white p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#181818]">
                  Quick Answers
                </h3>
                <div className="mt-3 divide-y divide-[#efe9dc] text-[13px]">
                  {d.faqs.map((f) => (
                    <div key={f.q} className="py-3">
                      <p className="font-semibold text-[#181818]">{f.q}</p>
                      <p className="mt-0.5 text-[#5e594f]">{f.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sticky Registration Action Card */}
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl border border-[#e4dccb] bg-white p-5 shadow-sm lg:sticky lg:top-4">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                  <span className="h-2 w-2 rounded-sm bg-[#FFD400]" aria-hidden="true" />
                  Registration
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 font-display text-[24px] font-extrabold uppercase text-[#C93B2B]">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                  {d.deadlineLabel}
                </p>

                <div className="mt-4 flex flex-col gap-2.5">
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rail-btn-primary h-11 w-full gap-1.5 text-[13px] uppercase tracking-wider"
                  >
                    Register on Official Site
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onToggleSave(d.id)}
                    className={`rail-btn-ghost h-10 w-full gap-1.5 text-[12px] uppercase tracking-wider cursor-pointer ${
                      saved ? 'bg-[#fff6c2]' : ''
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-[#FFD400]' : ''}`} aria-hidden="true" />
                    {saved ? 'Saved in My Tickets' : 'Save for Later'}
                  </button>

                  {gcalUrl && (
                    <a
                      href={gcalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rail-btn-ghost h-10 w-full gap-1.5 text-[12px] uppercase tracking-wider"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add to Google Calendar
                    </a>
                  )}

                  {d.deadlineIso && (
                    <button
                      type="button"
                      onClick={() => downloadIcsFile(opp)}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#e4dccb] bg-[#faf7f0] text-[12px] font-semibold text-[#3d3a34] hover:border-[#181818] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download .ics Pass
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleRegistered(d.id)}
                      className={`inline-flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold uppercase cursor-pointer ${
                        registered
                          ? 'border-[#15803D] bg-[#15803D] text-white'
                          : 'border-[#dcd2bf] bg-white text-[#181818] hover:border-[#181818]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {registered ? 'Booked' : 'Registered?'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onFindCrew(d);
                      }}
                      className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#dcd2bf] bg-white text-[11px] font-bold uppercase text-[#181818] hover:border-[#181818] cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Find Crew
                    </button>
                  </div>
                </div>

                {/* Share with team */}
                <div className="mt-5 border-t border-[#efe9dc] pt-4">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8e887c]">
                    <span className="h-2 w-2 rounded-sm bg-[#FFD400]" aria-hidden="true" />
                    Share With Your Team
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcd2bf] bg-white px-3 py-1.5 text-[11px] font-bold uppercase text-[#181818] hover:border-[#181818]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(d.url)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#dcd2bf] bg-white px-3 py-1.5 text-[11px] font-bold uppercase text-[#181818] hover:border-[#181818] cursor-pointer"
                    >
                      Copy Link
                    </button>
                  </div>
                </div>

                {/* Free verification note */}
                <div className="mt-4 rounded-lg border border-[#ebe2c8] bg-[#fff9db] p-3 text-[11px] leading-relaxed text-[#5c5328]">
                  Verified <strong>₹0 entry fee</strong> from {d.source}. Always review full rules on the official portal before submitting.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
