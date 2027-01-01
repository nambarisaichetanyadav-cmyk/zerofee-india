import type { Opportunity } from '../types';
import type { Destination, DestinationKind, EventSubmission } from '../types/hackstation';

const PLATFORM_MAP: Record<string, string> = {
  Unstop: 'PLT 01',
  Devfolio: 'PLT 02',
  Devpost: 'PLT 03',
  HackerEarth: 'PLT 04',
  Codeforces: 'PLT 05',
  CodeChef: 'PLT 06',
  LeetCode: 'PLT 07',
  Internshala: 'PLT 08',
  AtCoder: 'PLT 09',
  Remotive: 'PLT 10',
  Arbeitnow: 'PLT 11',
  Submission: 'PLT 12',
};

function mapKind(opp: Opportunity): DestinationKind {
  if (opp.category === 'hackathon') return 'hackathon';
  if (opp.category === 'quiz') return 'quiz';
  if (opp.category === 'internship') return 'internship';
  if (opp.category === 'competition') return 'competition';
  return 'startup';
}

function isBeginner(opp: Opportunity): boolean {
  const hay = `${opp.title} ${opp.description} ${opp.tags.join(' ')} ${opp.eligibility.join(' ')}`.toLowerCase();
  return /beginner|student|fresher|all|open to|first.?time|undergraduate|college/.test(hay);
}

function computeSerial(code: string, id: string): string {
  const digits = id.replace(/\D/g, '').slice(-6);
  if (digits.length >= 4) return digits.padStart(6, '0');
  return code.replace('HS-', '100');
}

function computePrizeShort(prize: string | null): string {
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

export function optimizeImageUrl(
  url: string | null | undefined,
  kind: 'cover' | 'logo' = 'cover'
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Skip Devpost's default grey placeholder GIF so locomotive emblem renders immediately
  if (/thumbnail-placeholder-/i.test(trimmed)) return null;

  // Devpost CloudFront: /datas/original.{png|jpg} averages 800 KB (up to 4.6 MB!).
  // medium_square.{png|jpg} cuts total across all 32 covers from 25.5 MB -> 1.16 MB (95.5% smaller).
  if (trimmed.includes('d112y698adiu2z.cloudfront.net/')) {
    return trimmed.replace(/\/datas\/original\.(png|jpe?g)$/i, '/datas/medium_square.$1');
  }

  // Unstop CloudFront: resize lambda-pdfs banners (80% smaller) & 150x150 logos (79% smaller).
  // Intentionally leave /mobile_banner/ untouched (verified ?d= inflates compressed PNGs 4x).
  if (trimmed.includes('d8it4huxumps7.cloudfront.net/') && !trimmed.includes('?')) {
    if (kind === 'cover' && trimmed.includes('/lambda-pdfs/opportunity-bannerImages/')) {
      return `${trimmed}?d=600x340`;
    }
    if (kind === 'logo' && trimmed.includes('/uploads/images/150x150/')) {
      return `${trimmed}?d=160x160`;
    }
  }

  return trimmed;
}

function computeCloseParts(
  iso: string | null,
  fallback: string,
  nowMs: number
): { date: string; sub: string; urgent: boolean } {
  if (!iso) {
    return {
      date: fallback.replace(/^(TODAY|TMRW)\s*·\s*/i, '').slice(0, 10) || 'OPEN',
      sub: 'Open now',
      urgent: false,
    };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { date: 'OPEN', sub: fallback.slice(0, 16), urgent: false };
  }
  const dateStr = d
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
    .toUpperCase();
  const diffDays = Math.ceil((d.getTime() - nowMs) / 86400000);
  if (diffDays <= 0) return { date: dateStr, sub: 'today', urgent: true };
  if (diffDays === 1) return { date: dateStr, sub: 'tomorrow', urgent: true };
  if (diffDays <= 7) return { date: dateStr, sub: `in ${diffDays} days`, urgent: true };
  return { date: dateStr, sub: `in ${diffDays} days`, urgent: false };
}

export function formatDepartureTime(deadlineIso: string | null, fallback: string): string {
  if (!deadlineIso) return fallback;
  const target = new Date(deadlineIso);
  if (Number.isNaN(target.getTime())) return fallback;
  const now = new Date();
  const ist: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };
  const todayKey = new Intl.DateTimeFormat('en-CA', ist).format(now);
  const targetKey = new Intl.DateTimeFormat('en-CA', ist).format(target);
  const datePart = target
    .toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' })
    .toUpperCase();

  if (target.getTime() < now.getTime()) return 'DEPARTED';
  if (todayKey === targetKey) return `TODAY · ${datePart}`;
  const diffDays = Math.ceil(
    (new Date(`${targetKey}T00:00:00+05:30`).getTime() -
      new Date(`${todayKey}T00:00:00+05:30`).getTime()) /
      86400000
  );
  if (diffDays === 1) return `TMRW · ${datePart}`;
  if (diffDays <= 14) return `IN ${diffDays}D · ${datePart}`;
  return datePart;
}

export function isClosingWithinDays(d: Destination, days: number): boolean {
  if (!d.deadlineIso) return false;
  const diff = new Date(d.deadlineIso).getTime() - Date.now();
  return diff >= 0 && diff <= days * 86400000;
}

export function adaptOpportunityToDestination(
  opp: Opportunity,
  index: number,
  nowMs: number = Date.now()
): Destination {
  const kind = mapKind(opp);
  const endMs = opp.deadlineIso ? new Date(opp.deadlineIso).getTime() : NaN;
  const isOpen = Number.isNaN(endMs) ? true : endMs >= nowMs - 2 * 3600 * 1000;
  const teamLabel = opp.teamSizeLabel || (kind === 'hackathon' ? '1–4 members' : 'Individual');
  const isIndividualAllowed = /individual|solo|1\s*[–-]/i.test(teamLabel) || kind !== 'hackathon';

  const cleanPrize =
    opp.rewardLabel &&
    !/see\s+(official\s+)?(details|page|listing|contest)/i.test(opp.rewardLabel) &&
    !/^\$\s*0\b/i.test(opp.rewardLabel)
      ? opp.rewardLabel
      : null;

  const code = `HS-${String(index + 1).padStart(3, '0')}`;
  const closeParts = computeCloseParts(opp.deadlineIso, opp.deadlineLabel, nowMs);

  return {
    id: opp.id,
    code,
    platform: PLATFORM_MAP[opp.source] || 'PLT 10',
    title: opp.title,
    organizer: opp.organizer,
    kind,
    isHackathon: kind === 'hackathon',
    mode: opp.mode,
    location: opp.location,
    city: opp.city,
    source: opp.source,
    url: opp.url,
    bannerUrl: optimizeImageUrl(opp.coverUrl, 'cover'),
    logoUrl: optimizeImageUrl(opp.logoUrl, 'logo'),
    serial: computeSerial(code, opp.id),
    prizeShort: computePrizeShort(cleanPrize),
    closeDate: closeParts.date,
    closeSub: closeParts.sub,
    isUrgent: closeParts.urgent,
    isFree: opp.entryFee === 0,
    feeLabel: opp.entryFee === 0 ? 'FREE · ₹0' : 'CHECK FEE',
    prizeLabel: cleanPrize,
    prizeNumeric: opp.rewardValueNumeric || 0,
    startsAtIso: opp.startsAtIso,
    deadlineIso: opp.deadlineIso,
    deadlineLabel: formatDepartureTime(opp.deadlineIso, opp.deadlineLabel),
    isOpen,
    eligibility: opp.eligibility.length > 0 ? opp.eligibility : ['Students & Builders'],
    teamSizeLabel: teamLabel,
    isIndividualAllowed,
    isBeginnerFriendly: isBeginner(opp),
    tags: opp.tags.length > 0 ? opp.tags : [kind],
    participantsCount: opp.participantsCount || 0,
    description: opp.description,
    schedule: [
      { stage: 'Registration Opens', detail: opp.startsAtIso ? formatDepartureTime(opp.startsAtIso, 'Live now') : 'Currently open' },
      { stage: 'Departure / Deadline', detail: formatDepartureTime(opp.deadlineIso, opp.deadlineLabel) },
      { stage: 'Format & Venue', detail: `${opp.mode.toUpperCase()} — ${opp.location}` },
    ],
    rules: [
      `Entry fee verified as ${opp.entryFee === 0 ? '₹0 (Free)' : 'Check official portal'} from ${opp.source}.`,
      `Eligibility: ${opp.eligibility.join(', ') || 'See official registration page'}.`,
      `Team format: ${teamLabel}. Always confirm complete rules on the organizer's official link before submitting.`,
    ],
    faqs: [
      { q: 'Is registration really free?', a: opp.feeVerifiedNote },
      { q: 'Where do I officially submit my registration?', a: `Click "Register on Official Site" to open the official ${opp.source} page directly.` },
      { q: 'Can I find a crew here first?', a: 'Yes — open Team Finder to match with builders who bring complementary skills.' },
    ],
    syncedAtIso: opp.syncedAtIso,
  };
}

export function adaptSubmissionToDestination(sub: EventSubmission, index: number): Destination {
  const isFree = /^\s*(free|0|₹\s*0|rs\.?\s*0)\b/i.test((sub.entryFee || 'free').trim());
  const deadlineMs = sub.deadline ? new Date(sub.deadline).getTime() : NaN;
  const endMs =
    sub.deadline && /^\d{4}-\d{2}-\d{2}$/.test(sub.deadline.trim())
      ? new Date(`${sub.deadline.trim()}T23:59:59+05:30`).getTime()
      : deadlineMs;
  const isOpen = Number.isNaN(endMs) ? true : endMs >= Date.now();
  const code = `ST-${String(index + 1).padStart(2, '0')}`;
  const closeParts = computeCloseParts(sub.deadline || null, sub.deadline || 'Open', Date.now());

  return {
    id: `sub-${sub.id}`,
    code,
    platform: 'PLT 12',
    title: sub.title,
    organizer: sub.organizer,
    kind: sub.kind,
    isHackathon: sub.kind === 'hackathon',
    mode: sub.mode,
    location: sub.location || (sub.mode === 'online' ? 'Online' : 'India'),
    city: sub.mode === 'online' ? null : sub.location,
    source: 'Community Submission',
    url: sub.registrationUrl,
    bannerUrl: optimizeImageUrl(sub.bannerUrl, 'cover'),
    logoUrl: null,
    serial: computeSerial(code, sub.id),
    prizeShort: computePrizeShort(sub.prizePool || null),
    closeDate: closeParts.date,
    closeSub: closeParts.sub,
    isUrgent: closeParts.urgent,
    isFree,
    feeLabel: isFree ? 'FREE · ₹0' : sub.entryFee,
    prizeLabel: sub.prizePool || null,
    prizeNumeric: Number((sub.prizePool || '').replace(/[^\d]/g, '')) || 0,
    startsAtIso: sub.eventStart || null,
    deadlineIso: sub.deadline || null,
    deadlineLabel: formatDepartureTime(sub.deadline || null, sub.deadline || 'Open'),
    isOpen,
    eligibility: [sub.eligibility || 'Open to Students'],
    teamSizeLabel: sub.teamSize || '1–4 members',
    isIndividualAllowed: true,
    isBeginnerFriendly: true,
    tags: sub.technologies.length > 0 ? sub.technologies : [sub.kind],
    participantsCount: 0,
    description: sub.description,
    schedule: [
      { stage: 'Event Start', detail: sub.eventStart || 'TBA' },
      { stage: 'Event End', detail: sub.eventEnd || 'TBA' },
      { stage: 'Departure / Deadline', detail: sub.deadline || 'TBA' },
    ],
    rules: sub.rules ? sub.rules.split('\n').filter(Boolean) : ['Follow organizer guidelines on the official link.'],
    faqs: [
      { q: 'Who submitted this event?', a: `Submitted by organizer via HackStation (${sub.status}).` },
    ],
    syncedAtIso: sub.createdAt,
  };
}
