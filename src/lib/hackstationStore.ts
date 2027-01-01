import type {
  Connection,
  Crew,
  CrewRequest,
  EventSubmission,
  Message,
  NotificationItem,
  TravelPass,
} from '../types/hackstation';

export interface HackStationState {
  currentUserId: string | null;
  profiles: TravelPass[];
  crews: Crew[];
  requests: CrewRequest[];
  connections: Connection[];
  messages: Message[];
  notifications: NotificationItem[];
  savedIds: string[];
  registeredIds: string[];
  submissions: EventSubmission[];
}

const STORAGE_KEY = 'hackstation:db:v1';

export const EMPTY_STATE: HackStationState = {
  currentUserId: null,
  profiles: [],
  crews: [],
  requests: [],
  connections: [],
  messages: [],
  notifications: [],
  savedIds: [],
  registeredIds: [],
  submissions: [],
};

export function loadLocalState(): HackStationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<HackStationState>;
    return {
      currentUserId: parsed.currentUserId ?? null,
      profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
      crews: Array.isArray(parsed.crews) ? parsed.crews : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      connections: Array.isArray(parsed.connections) ? parsed.connections : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      registeredIds: Array.isArray(parsed.registeredIds) ? parsed.registeredIds : [],
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveLocalState(state: HackStationState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function canMessageUser(
  meId: string | null,
  otherId: string,
  connections: Connection[],
  crews: Crew[]
): boolean {
  if (!meId || meId === otherId) return false;
  const connected = connections.some(
    (c) =>
      c.status === 'accepted' &&
      ((c.requesterId === meId && c.receiverId === otherId) ||
        (c.receiverId === meId && c.requesterId === otherId))
  );
  if (connected) return true;
  return crews.some(
    (cr) => cr.memberIds.includes(meId) && cr.memberIds.includes(otherId)
  );
}
