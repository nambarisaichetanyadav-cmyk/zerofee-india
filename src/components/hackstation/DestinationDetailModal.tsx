import { useEffect, useRef, useState } from 'react';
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
    logoUrl: d.logoUrl,
    coverUrl: d.bannerUrl,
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
  const [bFail, setBFail] = useState(false);
  const [lFail, setLFail] = useState(false);

  useEffect(() => {
    setBFail(false);
    setLFail(false);
  }, [d?.id]);

  useEffect(() => {
    if (!d) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [d, onClose]);

  if (!d) return null;

  const opp = toOpportunity(d);
  const gcalUrl = buildGoogleCalendarUrl(opp);
  const waUrl = buildWhatsAppShareUrl(opp, true);
  const startDate = d.startsAtIso
    ? new Date(d.startsAtIso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase()
    : 'LIVE';
  const pltNum = d.platform.replace('PLT ', '').padStart(2, '0');
  const fullSerial = `Nº. ${d.serial}-0${pltNum}`;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-5 isolate" role="dialog" aria-modal="true" aria-labelledby="ticket-detail-title">
      <div className="fixed inset-0 bg-black/80" onClick={onClose} aria-hidden="true" />
      <div className="relative z-20 flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#303030] bg-[#0a0a0a] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#242424] bg-[#141414] px-5 py-3">
          <div className="flex items-center gap-2 font-mono-num text-[11px] uppercase tracking-wider text-[#d4d4d4]">
            <span className="rounded bg-[#FFD400] px-1.5 py-0.5 font-bold text-[#0a0a0a]">{d.platform}</span>
            <span>{d.code}</span>
            <span className="text-[#525252]">•</span>
            <span>{d.source}</span>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-[#333] text-white hover:border-[#FFD400] hover:text-[#FFD400] cursor-pointer" aria-label="Close ticket details">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 thin-scroll sm:p-6">
          {/* Top Hero: Exact Same Vintage Tri-Panel Horizontal Railway Ticket */}
          <div className="vintage-ticket flex min-w-0 flex-col overflow-hidden sm:flex-row sm:items-stretch">
            {/* Side perforated ticket teeth */}
            <span className="vintage-teeth-l" aria-hidden="true" />
            <span className="vintage-teeth-r" aria-hidden="true" />

            {/* PANEL 1: Left Cover Artwork / Framed Logo / Locomotive Fallback */}
            <div className="relative h-[180px] w-full shrink-0 overflow-hidden bg-[#101010] p-3 sm:h-auto sm:w-[290px] md:w-[320px]">
              <div className="relative h-full w-full overflow-hidden border border-[#2f2f2f] bg-[#141414]">
                {d.bannerUrl && !bFail ? (
                  <img
                    src={d.bannerUrl}
                    alt={`${d.title} cover`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    onError={() => setBFail(true)}
                  />
                ) : d.logoUrl && !lFail ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#121212] p-4">
                    <img
                      src={d.logoUrl}
                      alt={d.organizer}
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 rounded-lg border border-[#2f2f2f] bg-white object-contain p-2"
                      onError={() => setLFail(true)}
                    />
                    <span className="line-clamp-1 font-display text-[13px] font-bold uppercase tracking-widest text-[#FFD400]">
                      {d.source}
                    </span>
                  </div>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-between bg-[#121212] px-4 py-3 text-center">
                    <div>
                      <p className="font-mono-num text-[9px] uppercase tracking-[0.26em] text-[#a3a3a3]">
                        ── RAILWAY ──
                      </p>
                      <p className="mt-0.5 font-display text-[22px] font-extrabold uppercase tracking-[0.08em] text-[#FFD400] leading-none">
                        HACKSTATION
                      </p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-[#d4d4d4]">
                        {d.kind}
                      </p>
                    </div>
                    <svg viewBox="0 0 180 56" className="h-12 w-36 text-[#FFD400]" fill="currentColor" aria-hidden="true">
                      <rect x="20" y="16" width="38" height="24" rx="2" />
                      <rect x="26" y="21" width="12" height="9" fill="#121212" />
                      <rect x="42" y="21" width="10" height="9" fill="#121212" />
                      <rect x="58" y="20" width="76" height="20" />
                      <rect x="116" y="6" width="12" height="16" />
                      <polygon points="113,6 131,6 128,10 116,10" />
                      <rect x="86" y="13" width="16" height="8" rx="4" />
                      <polygon points="134,26 154,40 134,40" />
                      <circle cx="38" cy="45" r="8" fill="#121212" stroke="currentColor" strokeWidth="2.5" />
                      <circle cx="62" cy="45" r="8" fill="#121212" stroke="currentColor" strokeWidth="2.5" />
                      <circle cx="86" cy="45" r="8" fill="#121212" stroke="currentColor" strokeWidth="2.5" />
                      <circle cx="110" cy="46" r="6" fill="#121212" stroke="currentColor" strokeWidth="2" />
                      <circle cx="126" cy="46" r="6" fill="#121212" stroke="currentColor" strokeWidth="2" />
                      <line x1="12" y1="53" x2="168" y2="53" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </div>
                )}
                <span
                  className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider ${
                    d.isUrgent
                      ? 'bg-[#FFD400] text-[#0a0a0a]'
                      : 'border border-[#333333] bg-[#0a0a0a]/90 text-white'
                  }`}
                >
                  {registered ? 'Registered' : d.isUrgent ? 'Final Call' : 'Open'}
                </span>
              </div>
            </div>

            {/* PANEL 2: Middle Classic Vintage Ticket Ledger */}
            <div className="flex min-w-0 flex-1 flex-col justify-between border-t border-dashed border-[#3d3d3d] px-4 py-4 sm:border-t-0 sm:border-l-[1.5px] sm:px-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2
                    id="ticket-detail-title"
                    className="min-w-0 font-display text-[24px] font-extrabold uppercase leading-tight tracking-wide text-white sm:text-[26px]"
                  >
                    {d.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onToggleSave(d.id)}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border cursor-pointer ${
                      saved
                        ? 'border-[#FFD400] bg-[#FFD400]/15 text-[#FFD400]'
                        : 'border-[#333333] bg-[#1a1a1a] text-[#d4d4d4] hover:border-[#FFD400] hover:text-[#FFD400]'
                    }`}
                    aria-label={saved ? 'Remove from saved' : 'Save ticket'}
                  >
                    <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#FFD400] stroke-[#FFD400]' : ''}`} aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-1.5 inline-block bg-[#242424] px-2.5 py-0.5 font-mono-num text-[11px] font-semibold tracking-[0.12em] text-[#FFD400]">
                  {fullSerial}
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-5">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8a8a8a]">Platform</p>
                    <p className="font-display text-[34px] font-extrabold leading-none text-white tabular-nums">
                      P{pltNum}
                    </p>
                  </div>
                  <div className="min-w-0 pb-0.5">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
                      {d.mode} · {d.mode === 'online' ? 'Remote' : d.city || d.location}
                    </p>
                    <p className="truncate font-ui text-[14px] font-semibold text-[#FFD400]">
                      by {d.organizer}
                    </p>
                  </div>
                </div>

                {/* Classic 2×2 Ruled Vintage Ledger Grid */}
                <div className="mt-3 grid grid-cols-2 border border-[#3a3a3a] font-mono-num text-[11px]">
                  <div className="flex items-center justify-between gap-2 border-b border-r border-[#3a3a3a] px-2.5 py-1.5">
                    <span className="text-[9px] uppercase text-[#8a8a8a]">Board By</span>
                    <span className="truncate font-bold text-[#FFD400]">{d.closeDate}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#3a3a3a] px-2.5 py-1.5">
                    <span className="text-[9px] uppercase text-[#8a8a8a]">Journey</span>
                    <span className="truncate font-semibold text-white">{startDate}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-r border-[#3a3a3a] px-2.5 py-1.5">
                    <span className="text-[9px] uppercase text-[#8a8a8a]">City</span>
                    <span className="truncate font-semibold text-white">{d.mode === 'online' ? 'ONLINE' : (d.city || 'INDIA').slice(0, 14)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <span className="text-[9px] uppercase text-[#8a8a8a]">Portal</span>
                    <span className="truncate font-semibold text-[#d4d4d4]">{d.source}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#a3a3a3]">Entry Fare:</span>
                  <span className="font-mono-num text-[13px] font-bold text-[#FFD400]">₹0 FREE</span>
                </div>
                <span className="text-[10px] font-bold italic uppercase tracking-wider text-[#d4d4d4]">
                  {d.kind} single ticket · {d.closeSub}
                </span>
              </div>
            </div>

            {/* PANEL 3: Right Narrow Vertical Control Stub */}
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
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#2a2a2a] bg-[#141414] sm:grid-cols-3 divide-x divide-y divide-[#242424]">
                {[
                  { icon: Calendar, label: 'When', value: d.closeDate },
                  { icon: MapPin, label: 'Where', value: d.mode === 'online' ? 'Online' : d.city || d.location },
                  { icon: Users, label: 'Team', value: d.teamSizeLabel },
                  { icon: Ticket, label: 'Entry Fee', value: 'Free (₹0)' },
                  { icon: Trophy, label: 'Prize Pool', value: d.prizeLabel || 'On official page' },
                  { icon: ShieldCheck, label: 'Who can join', value: d.eligibility[0] || 'Students' },
                ].map((cell) => (
                  <div key={cell.label} className="p-3.5">
                    <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#737373]">
                      <cell.icon className="h-3 w-3 text-[#FFD400]" aria-hidden="true" /> {cell.label}
                    </p>
                    <p className="mt-1 truncate text-[13px] font-semibold text-white">{cell.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#FFD400]">About This {d.kind}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#d4d4d4]">{d.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {d.tags.map((t) => (
                    <span key={t} className="rounded border border-[#303030] bg-[#1c1c1c] px-2 py-0.5 text-[11px] font-semibold text-white">{t}</span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#FFD400]">Route</h3>
                <div className="relative mt-4 space-y-5 pl-7">
                  <span className="absolute bottom-2 left-[7px] top-2 border-l-2 border-dashed border-[#3a3a3a]" aria-hidden="true" />
                  {d.schedule.map((s) => (
                    <div key={s.stage} className="relative">
                      <span className="absolute -left-7 top-1 h-4 w-4 rounded-full border-[3px] border-[#0a0a0a] bg-[#FFD400]" aria-hidden="true" />
                      <p className="font-display text-[17px] font-bold uppercase tracking-wide text-white">{s.stage}</p>
                      <p className="text-[13px] text-[#a3a3a3]">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-5">
                <h3 className="font-display text-[22px] font-extrabold uppercase text-[#FFD400]">Quick Answers</h3>
                <div className="mt-3 divide-y divide-[#242424] text-[13px]">
                  {d.faqs.map((f) => (
                    <div key={f.q} className="py-3">
                      <p className="font-semibold text-white">{f.q}</p>
                      <p className="mt-0.5 text-[#a3a3a3]">{f.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-5 lg:sticky lg:top-4">
                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]">
                  <span className="h-2 w-2 rounded-sm bg-[#FFD400]" aria-hidden="true" /> Registration
                </p>
                <p className="mt-2 flex items-center gap-1.5 font-display text-[24px] font-extrabold uppercase text-[#FFD400]">
                  <Clock className="h-5 w-5 shrink-0" aria-hidden="true" /> {d.deadlineLabel}
                </p>

                <div className="mt-4 flex flex-col gap-2.5">
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="rail-btn-primary h-11 w-full gap-1.5 text-[13px] uppercase tracking-wider">
                    Register on Official Site <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <button type="button" onClick={() => onToggleSave(d.id)} className="rail-btn-ghost h-10 w-full gap-1.5 text-[12px] uppercase tracking-wider cursor-pointer">
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-[#FFD400] stroke-[#FFD400]' : ''}`} aria-hidden="true" />
                    {saved ? 'Saved in My Tickets' : 'Save for Later'}
                  </button>
                  {gcalUrl && (
                    <a href={gcalUrl} target="_blank" rel="noopener noreferrer" className="rail-btn-ghost h-10 w-full gap-1.5 text-[12px] uppercase tracking-wider">
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" /> Add to Google Calendar
                    </a>
                  )}
                  {d.deadlineIso && (
                    <button type="button" onClick={() => downloadIcsFile(opp)} className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[#303030] bg-[#1a1a1a] text-[12px] font-semibold text-white hover:border-[#FFD400] cursor-pointer">
                      <Download className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" /> Download .ics Pass
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button type="button" onClick={() => onToggleRegistered(d.id)} className={`inline-flex h-9 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold uppercase cursor-pointer ${registered ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]' : 'border-[#333] bg-[#1a1a1a] text-white hover:border-[#FFD400]'}`}>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" /> {registered ? 'Booked' : 'Registered?'}
                    </button>
                    <button type="button" onClick={() => { onClose(); onFindCrew(d); }} className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-[#333] bg-[#1a1a1a] text-[11px] font-bold uppercase text-white hover:border-[#FFD400] cursor-pointer">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" /> Find Crew
                    </button>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#242424] pt-4">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a3a3a3]">
                    <span className="h-2 w-2 rounded-sm bg-[#FFD400]" aria-hidden="true" /> Share With Your Team
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <a href={waUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-bold uppercase text-white hover:border-[#FFD400]">
                      <MessageCircle className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" /> WhatsApp
                    </a>
                    <button type="button" onClick={() => navigator.clipboard?.writeText(d.url)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333] bg-[#1a1a1a] px-3 py-1.5 text-[11px] font-bold uppercase text-white hover:border-[#FFD400] cursor-pointer">
                      Copy Link
                    </button>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-[#FFD400]/30 bg-[#FFD400]/10 p-3 text-[11px] leading-relaxed text-[#e5e5e5]">
                  Verified <strong className="text-[#FFD400]">₹0 entry fee</strong> from {d.source}. Always review full rules on the official portal before submitting.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
