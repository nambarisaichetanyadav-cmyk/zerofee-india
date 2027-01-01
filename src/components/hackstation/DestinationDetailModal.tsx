import { useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CalendarPlus,
  Check,
  Download,
  MessageCircle,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      <div className="fixed inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col border-2 border-[#111111] bg-[#F5F0E5]">
        {/* Top black signage header */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#FFD600] bg-[#111111] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
              <span className="bg-[#FFD600] px-1.5 py-0.5 text-[#111111]">{d.platform}</span>
              <span className="text-[#FFD600] tabular-nums">{d.code}</span>
              <span className="text-[#bbbbbb]">{d.kind}</span>
              <span className="bg-[#1c7c4a] px-1.5 py-0.5 text-white">{d.feeLabel}</span>
            </div>
            <h2
              id="ticket-detail-title"
              className="mt-2 font-display text-[22px] font-bold leading-tight text-white sm:text-[26px]"
            >
              {d.title}
            </h2>
            <p className="mt-1 text-[13px] text-[#cccccc]">{d.organizer}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#555555] text-white hover:border-[#FFD600] hover:text-[#FFD600] cursor-pointer"
            aria-label="Close ticket details"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Ticket Body */}
        <div className="flex-1 overflow-y-auto p-5 thin-scroll sm:p-6">
          {/* Route Strip */}
          <div className="border-2 border-[#111111] bg-white p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">Mode</p>
                <p className="font-display text-[15px] font-bold uppercase">{d.mode}</p>
                <p className="text-[12px] text-[#666666]">{d.location}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">Departure</p>
                <p className="font-display text-[15px] font-bold text-[#D94135] tabular-nums">{d.deadlineLabel}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">Prize Pool</p>
                <p className="font-display text-[15px] font-bold tabular-nums">{d.prizeLabel || 'See portal'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">Crew Size</p>
                <p className="font-display text-[15px] font-bold tabular-nums">{d.teamSizeLabel}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-5 border-2 border-[#111111] bg-white p-4">
            <h3 className="font-display text-[13px] font-bold uppercase tracking-wider">Overview</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#333333]">{d.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {d.tags.map((t) => (
                <span key={t} className="border border-[#111111] bg-[#F5F0E5] px-2 py-0.5 text-[11px] font-semibold uppercase">
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Schedule + Rules */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border-2 border-[#111111] bg-white p-4">
              <h3 className="font-display text-[13px] font-bold uppercase tracking-wider">Schedule</h3>
              <ul className="mt-2.5 divide-y divide-[#e5decb] text-[13px]">
                {d.schedule.map((s) => (
                  <li key={s.stage} className="py-2">
                    <p className="font-bold text-[#111111]">{s.stage}</p>
                    <p className="text-[#555555]">{s.detail}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-2 border-[#111111] bg-white p-4">
              <h3 className="font-display text-[13px] font-bold uppercase tracking-wider">Rules &amp; Eligibility</h3>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-[13px] text-[#333333]">
                {d.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* FAQs */}
          <div className="mt-4 border-2 border-[#111111] bg-white p-4">
            <h3 className="font-display text-[13px] font-bold uppercase tracking-wider">FAQs</h3>
            <div className="mt-2.5 divide-y divide-[#e5decb] text-[13px]">
              {d.faqs.map((f) => (
                <div key={f.q} className="py-2">
                  <p className="font-bold text-[#111111]">{f.q}</p>
                  <p className="mt-0.5 text-[#555555]">{f.a}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Utility row */}
          <div className="mt-4 flex flex-wrap gap-2">
            {gcalUrl && (
              <a
                href={gcalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rail-btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[11px] uppercase"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Google Calendar
              </a>
            )}
            {d.deadlineIso && (
              <button
                type="button"
                onClick={() => downloadIcsFile(opp)}
                className="rail-btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[11px] uppercase cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download .ics
              </button>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rail-btn-ghost inline-flex h-9 items-center gap-1.5 px-3 text-[11px] uppercase"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Share on WhatsApp
            </a>
          </div>
        </div>

        {/* Sticky action footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#111111] bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(d.id)}
              className={`inline-flex h-10 items-center gap-1.5 border-2 border-[#111111] px-3 font-display text-[12px] font-bold uppercase cursor-pointer ${
                saved ? 'bg-[#FFD600] text-[#111111]' : 'bg-white text-[#111111] hover:bg-[#F5F0E5]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              {saved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onToggleRegistered(d.id)}
              className={`inline-flex h-10 items-center gap-1.5 border-2 border-[#111111] px-3 font-display text-[12px] font-bold uppercase cursor-pointer ${
                registered ? 'bg-[#1c7c4a] text-white' : 'bg-white text-[#111111] hover:bg-[#F5F0E5]'
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {registered ? 'Ticket Booked' : 'Mark Registered'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFindCrew(d);
              }}
              className="rail-btn-ghost inline-flex h-10 items-center gap-1.5 px-3 text-[12px] uppercase cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Find Crew
            </button>
          </div>

          <a
            href={d.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rail-btn-primary inline-flex h-10 items-center gap-1.5 px-5 text-[12px] uppercase tracking-wider"
          >
            Board / Register
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
