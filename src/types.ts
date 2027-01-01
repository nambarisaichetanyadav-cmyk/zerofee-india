export type OpportunityCategory =
  | 'hackathon'
  | 'internship'
  | 'quiz'
  | 'competition'
  | 'fellowship';

export type OpportunityMode = 'online' | 'offline' | 'hybrid';

export type SourcePlatform =
  | 'Unstop'
  | 'Devfolio'
  | 'Devpost'
  | 'Internshala'
  | 'HackerEarth'
  | 'CodeChef'
  | 'Codeforces'
  | 'LeetCode'
  | 'AtCoder'
  | 'Remotive'
  | 'Arbeitnow'
  | 'Official Portal';

export interface Opportunity {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  mode: OpportunityMode;
  location: string;
  city: string | null;
  state: string | null;
  country: string;
  source: SourcePlatform;
  url: string;
  logoUrl: string | null;
  coverUrl?: string | null;
  entryFee: 0;
  feeVerifiedNote: string;
  rewardLabel: string | null;
  rewardValueNumeric: number;
  rewardKind: 'prize' | 'stipend' | 'certificate' | 'unknown';
  deadlineIso: string | null;
  deadlineLabel: string;
  startsAtIso: string | null;
  teamSizeLabel: string | null;
  eligibility: string[];
  tags: string[];
  participantsCount: number;
  description: string;
  syncedAtIso: string;
  isFlagship?: boolean;
}

export interface FlagshipPortal {
  id: string;
  name: string;
  organizer: string;
  category: OpportunityCategory;
  mode: OpportunityMode;
  url: string;
  cycle: string;
  entryFeeNote: string;
  highlights: string;
  audience: string;
  tags: string[];
}

export interface RejectedPaidSample {
  title: string;
  source: SourcePlatform;
  category: OpportunityCategory;
  reason: string;
}

export interface PrunedExpiredSample {
  title: string;
  source: SourcePlatform;
  reason: string;
}

export interface SourceSyncReport {
  source: SourcePlatform;
  status: 'ok' | 'partial' | 'skipped';
  fetchedCount: number;
  keptFreeCount: number;
  rejectedPaidCount: number;
  rejectedClosedOrInvalid: number;
  note?: string;
}

export interface SyncMeta {
  lastSyncedIso: string;
  nextScheduledUtc: string;
  scheduleLabel: string;
  totalFreeOpportunities: number;
  totalPaidFilteredOut: number;
  prunedExpiredCount: number;
  prunedSamples: PrunedExpiredSample[];
  aiMode: 'gemini' | 'openai' | 'heuristic';
  aiAuditedCount: number;
  aiFlaggedPaidCount: number;
  aiNote: string;
  byCategory: Record<OpportunityCategory, number>;
  byMode: Record<OpportunityMode, number>;
  bySource: Record<string, number>;
  sourceReports: SourceSyncReport[];
  rejectedPaidSamples: RejectedPaidSample[];
  flagshipCount: number;
}

export type ActiveView = 'discover' | 'cities' | 'calendar' | 'flagship' | 'sync' | 'saved';

export type SortOption = 'closing_soon' | 'popular' | 'reward' | 'newest';
