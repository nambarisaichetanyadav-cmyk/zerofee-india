import type { Opportunity, OpportunityCategory, OpportunityMode } from '../types';

export const CATEGORY_META: Record<
  OpportunityCategory,
  { label: string; plural: string }
> = {
  hackathon: { label: 'Hackathon', plural: 'Hackathons' },
  internship: { label: 'Internship', plural: 'Internships' },
  quiz: { label: 'Quiz', plural: 'Quizzes' },
  competition: { label: 'Competition', plural: 'Competitions' },
  fellowship: { label: 'Fellowship', plural: 'Fellowships' },
};

export const MODE_LABEL: Record<OpportunityMode, string> = {
  online: 'Online',
  offline: 'In-person',
  hybrid: 'Hybrid',
};

export function getDaysRemaining(deadlineIso: string | null): number | null {
  if (!deadlineIso) return null;
  const target = new Date(deadlineIso).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
}

export function isClosingSoon(opp: Opportunity): boolean {
  const days = getDaysRemaining(opp.deadlineIso);
  return days !== null && days >= 0 && days <= 7;
}

export function formatLiveDeadline(
  deadlineIso: string | null,
  fallbackLabel: string
): string {
  // Keep explicit start-date labels for live contests (CodeChef/Codeforces/LeetCode/Devpost)
  if (!deadlineIso || /^(Starts in|Live\s*·|about\s+)/i.test(fallbackLabel)) {
    return fallbackLabel;
  }
  const target = new Date(deadlineIso);
  if (Number.isNaN(target.getTime())) return fallbackLabel;

  const now = new Date();
  const istOpts: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };
  const todayIst = new Intl.DateTimeFormat('en-CA', istOpts).format(now);
  const targetIst = new Intl.DateTimeFormat('en-CA', istOpts).format(target);
  const datePart = target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  if (target.getTime() < now.getTime()) return `Closed · ${datePart}`;
  if (todayIst === targetIst) return `Closes today · ${datePart}`;

  const diffDays = Math.ceil(
    (new Date(`${targetIst}T00:00:00+05:30`).getTime() -
      new Date(`${todayIst}T00:00:00+05:30`).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  if (diffDays === 1) return `Tomorrow · ${datePart}`;
  if (diffDays > 1 && diffDays <= 14) return `${diffDays} days left · ${datePart}`;
  return datePart;
}

export function formatSyncTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return (
    d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
      hour12: true,
    }) + ' IST'
  );
}

export function formatNextSyncCountdown(nextUtcIso: string): string {
  const diffMs = new Date(nextUtcIso).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Soon';
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${mins}m`;
}

export function formatCount(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function initials(text: string): string {
  return (
    text
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'ZF'
  );
}
