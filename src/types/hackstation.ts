export type StationView =
  | 'station'
  | 'hackathons'
  | 'events'
  | 'crew'
  | 'community'
  | 'tickets'
  | 'inbox'
  | 'profile';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Veteran';

export type LookingStatus =
  | 'looking_for_team'
  | 'looking_for_teammates'
  | 'not_looking';

export type DestinationKind =
  | 'hackathon'
  | 'workshop'
  | 'conference'
  | 'meetup'
  | 'webinar'
  | 'competition'
  | 'talk'
  | 'startup'
  | 'quiz'
  | 'internship';

export type ParticipationMode = 'online' | 'offline' | 'hybrid';

export interface Destination {
  id: string;
  code: string; // e.g. HS-014
  platform: string; // e.g. PLT 01
  title: string;
  organizer: string;
  kind: DestinationKind;
  isHackathon: boolean;
  mode: ParticipationMode;
  location: string;
  city: string | null;
  source: string;
  url: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  serial: string;
  prizeShort: string;
  closeDate: string;
  closeSub: string;
  isUrgent: boolean;
  isFree: boolean;
  feeLabel: string;
  prizeLabel: string | null;
  prizeNumeric: number;
  startsAtIso: string | null;
  deadlineIso: string | null;
  deadlineLabel: string;
  isOpen: boolean;
  eligibility: string[];
  teamSizeLabel: string;
  isIndividualAllowed: boolean;
  isBeginnerFriendly: boolean;
  tags: string[];
  participantsCount: number;
  description: string;
  schedule: { stage: string; detail: string }[];
  rules: string[];
  faqs: { q: string; a: string }[];
  syncedAtIso: string;
}

export interface ProjectItem {
  title: string;
  url: string;
  summary: string;
}

export interface TravelPass {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  college: string;
  branch?: string;
  year?: string;
  rollNumber?: string;
  teamRole?: string;
  location: string;
  bio: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  interests: string[];
  projects: ProjectItem[];
  achievements: string[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  preferredTech: string[];
  availableHours: number;
  preferredThemes: string[];
  lookingStatus: LookingStatus;
  participatedHackathons: string[];
  role: 'builder' | 'organizer' | 'admin';
  createdAt: string;
}

export interface Crew {
  id: string;
  name: string;
  description: string;
  logoUrl: string;
  hackathonId: string | null;
  hackathonTitle: string;
  requiredSkills: string[];
  preferredBranches?: string[];
  rolesNeeded?: string[];
  beginnerFriendly?: boolean;
  maxSize: number;
  visibility: 'public' | 'invite_only';
  ownerId: string;
  memberIds: string[];
  createdAt: string;
}

export interface CrewRequest {
  id: string;
  crewId: string;
  kind: 'request' | 'invite';
  senderId: string;
  receiverId: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  createdAt: string;
}

export interface Connection {
  id: string;
  requesterId: string;
  receiverId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string | null;
  crewId: string | null;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  kind: 'invite' | 'request' | 'accepted' | 'declined' | 'connection' | 'message' | 'submission';
  title: string;
  body: string;
  linkView: StationView;
  read: boolean;
  createdAt: string;
}

export interface EventSubmission {
  id: string;
  submittedBy: string;
  title: string;
  description: string;
  bannerUrl: string;
  organizer: string;
  kind: DestinationKind;
  mode: ParticipationMode;
  location: string;
  registrationUrl: string;
  eventStart: string;
  eventEnd: string;
  deadline: string;
  prizePool: string;
  entryFee: string;
  eligibility: string;
  teamSize: string;
  technologies: string[];
  rules: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface MatchResult {
  pass: TravelPass;
  score: number;
  complementarySkills: string[];
  sharedInterests: string[];
  sharedThemes: string[];
  isCrossBranch?: boolean;
  reasons: string[];
}
