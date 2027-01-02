export const STUDENT_BRANCHES = [
  'CSE',
  'CSM (AI & ML)',
  'CSD (Data Science)',
  'CSIT',
  'IT',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'CHEM',
  'BioTech',
  'Design / B.Des',
  'MBA / BBA',
  'MCA / BCA',
  'M.Tech / PG',
  'Other',
] as const;

export const STUDENT_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'PG / MBA',
] as const;

export const TEAM_ROLES = [
  'Beginner (Ready to Learn)',
  'Frontend / UI',
  'Backend / API',
  'AI / ML Explorer',
  'UI / UX Designer',
  'Pitch & Slides',
  'Research & Docs',
  'Hardware / IoT',
] as const;

export const ICEBREAKER_MESSAGES = [
  "Hi! I'm new to hackathons and excited to learn — can I join and help with UI, testing, or the pitch deck?",
  "Hey! I'm looking for a balanced cross-branch team for our next hackathon. Happy to take any role!",
  "Hi! Would love to team up with seniors (3rd/4th year) and contribute to building the prototype.",
] as const;

export const CLERK_PUBLISHABLE_KEY = (
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined
)?.trim();

export const isClerkConfigured = Boolean(
  CLERK_PUBLISHABLE_KEY && /^pk_(test|live)_/.test(CLERK_PUBLISHABLE_KEY)
);

/**
 * Only 3rd Year, 4th Year, and PG / MBA students may add a public bio.
 * 1st Year & 2nd Year focus on skills, roles, and learning goals instead.
 */
export function canHaveBio(year: string | undefined): boolean {
  if (!year) return false;
  return /^(3rd|4th|pg|mba|final|m\.tech)/i.test(year.trim());
}

export function isSeniorYear(year: string | undefined): boolean {
  return canHaveBio(year);
}

export function shortBranch(branch: string | undefined): string {
  if (!branch) return '';
  if (branch.startsWith('CSM')) return 'CSM';
  if (branch.startsWith('CSD')) return 'CSD';
  if (branch.startsWith('Design')) return 'Design';
  if (branch.startsWith('MBA')) return 'MBA';
  if (branch.startsWith('MCA')) return 'MCA';
  if (branch.startsWith('M.Tech')) return 'M.Tech';
  return branch;
}
