export const MVGR_DOMAIN = 'mvgrce.edu.in';
export const MVGR_COLLEGE_NAME = 'MVGR College of Engineering (Autonomous), Vizianagaram';

export const MVGR_BRANCHES = [
  'CSE',
  'CSM (AI & ML)',
  'CSD (Data Science)',
  'CSIT',
  'CS & IoT / Cyber',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'CHEM',
  'IT',
  'MBA',
  'BBA',
  'M.Tech',
] as const;

export const MVGR_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'PG / MBA',
] as const;

export const CLERK_PUBLISHABLE_KEY = (
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined
)?.trim();

export const isClerkConfigured = Boolean(
  CLERK_PUBLISHABLE_KEY && /^pk_(test|live)_/.test(CLERK_PUBLISHABLE_KEY)
);

export function isMvgrEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const cleaned = email.trim().toLowerCase();
  return cleaned.endsWith(`@${MVGR_DOMAIN}`) && cleaned.indexOf('@') > 0;
}

export function shortBranch(branch: string | undefined): string {
  if (!branch) return '';
  if (branch.startsWith('CSM')) return 'CSM';
  if (branch.startsWith('CSD')) return 'CSD';
  if (branch.startsWith('CS & IoT')) return 'CS-IoT';
  return branch;
}

export function extractMvgrBranchHint(email: string): string {
  const lower = email.toLowerCase();
  if (/\.csm@|csm/.test(lower)) return 'CSM (AI & ML)';
  if (/\.csd@|csd/.test(lower)) return 'CSD (Data Science)';
  if (/\.csit@|csit/.test(lower)) return 'CSIT';
  if (/\.cse@|cse/.test(lower)) return 'CSE';
  if (/\.ece@|ece/.test(lower)) return 'ECE';
  if (/\.eee@|eee/.test(lower)) return 'EEE';
  if (/\.mech@|mech/.test(lower)) return 'MECH';
  if (/\.civil@|civil/.test(lower)) return 'CIVIL';
  if (/\.chem@|chem/.test(lower)) return 'CHEM';
  if (/\.it@/.test(lower)) return 'IT';
  if (/\.mba@|mba/.test(lower)) return 'MBA';
  return '';
}
