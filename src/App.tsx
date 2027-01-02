import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { adaptOpportunityToDestination, adaptSubmissionToDestination } from './lib/destinations';
import {
  canMessageUser,
  loadLocalState,
  newId,
  saveLocalState,
  type HackStationState,
} from './lib/hackstationStore';
import { matchBuilders } from './lib/matching';
import {
  MVGR_COLLEGE_NAME,
  MVGR_DOMAIN,
  extractMvgrBranchHint,
  isClerkConfigured,
  isMvgrEmail,
} from './lib/mvgr';
import { ClerkBridge, type ClerkSyncUser } from './components/hackstation/ClerkBridge';
import type { Opportunity, SyncMeta } from './types';
import type {
  Crew,
  Destination,
  EventSubmission,
  NotificationItem,
  StationView,
  TravelPass,
} from './types/hackstation';
import { Navbar } from './components/hackstation/Navbar';
import { DepartureTicker } from './components/hackstation/DepartureTicker';
import { CommandPalette } from './components/hackstation/CommandPalette';
import { ChooMascot } from './components/hackstation/ChooMascot';
import { StationHome } from './components/hackstation/StationHome';
import { HackathonsView } from './components/hackstation/HackathonsView';
import { EventsView } from './components/hackstation/EventsView';
import { CrewView } from './components/hackstation/CrewView';
import { CommunityView } from './components/hackstation/CommunityView';
import { MyTicketsView } from './components/hackstation/MyTicketsView';
import { InboxView } from './components/hackstation/InboxView';
import { ProfileEditorView, PublicProfileModal } from './components/hackstation/ProfileViews';
import { DestinationDetailModal } from './components/hackstation/DestinationDetailModal';
import {
  AuthModal,
  NotificationsDrawer,
  SubmitEventModal,
} from './components/hackstation/Modals';

interface Toast {
  id: string;
  message: string;
  tone?: 'default' | 'error' | 'success';
}

function makeDefaultPass(
  id: string,
  email: string,
  name: string,
  meta?: { branch?: string; year?: string; avatarUrl?: string }
): TravelPass {
  return {
    id,
    email,
    name,
    avatarUrl: meta?.avatarUrl || '',
    college: MVGR_COLLEGE_NAME,
    branch: meta?.branch || extractMvgrBranchHint(email) || 'CSE',
    year: meta?.year || '2nd Year',
    rollNumber: '',
    location: 'Vizianagaram, AP',
    bio: '',
    skills: [],
    experienceLevel: 'Intermediate',
    interests: [],
    projects: [],
    achievements: [],
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
    preferredTech: [],
    availableHours: 10,
    preferredThemes: [],
    lookingStatus: 'looking_for_team',
    participatedHackathons: [],
    role: 'builder',
    createdAt: new Date().toISOString(),
  };
}

export function App() {
  const [store, setStore] = useState<HackStationState>(() => loadLocalState());
  const [rawOpps, setRawOpps] = useState<Opportunity[]>([]);
  const [syncMeta, setSyncMeta] = useState<SyncMeta | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<StationView>('station');
  const [initialHackathonTag, setInitialHackathonTag] = useState('');
  const [preselectedHackathonId, setPreselectedHackathonId] = useState<string | null>(null);
  const [initialRecipientId, setInitialRecipientId] = useState<string | null>(null);

  const [detailDest, setDetailDest] = useState<Destination | null>(null);
  const [publicProfile, setPublicProfile] = useState<TravelPass | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [nonMvgrEmail, setNonMvgrEmail] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const clerkSignOutRef = useRef<(() => Promise<void>) | null>(null);

  // Global Ctrl+K / Cmd+K Quick Station Jump
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toast = useCallback((message: string, tone: Toast['tone'] = 'default') => {
    const id = newId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Persist local state whenever it changes
  useEffect(() => {
    saveLocalState(store);
  }, [store]);

  // Instant-paint loader: serve CDN-cached JSON (with official cover banners) immediately,
  // then silently refresh open listings from /api/opportunities while preserving cached coverUrl images.
  const fetchOpportunities = useCallback(async () => {
    setLoadError(null);
    let cachedCovers = new Map<string, string>();
    try {
      const staticRes = await fetch('/data/opportunities.json');
      if (staticRes.ok) {
        const staticList: Opportunity[] = await staticRes.json();
        if (Array.isArray(staticList) && staticList.length > 0) {
          cachedCovers = new Map(
            staticList.filter((o) => o.coverUrl).map((o) => [o.id, o.coverUrl!])
          );
          setRawOpps(staticList);
          setSyncedAt(staticList[0]?.syncedAtIso || null);
          setLoadingOpps(false);
        }
      }
      fetch('/data/sync-meta.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((m) => {
          if (m) {
            setSyncMeta(m as SyncMeta);
            if (m.lastSyncedIso) setSyncedAt(m.lastSyncedIso);
          }
        })
        .catch(() => {});
    } catch {
      // Fall through to live API
    }

    try {
      const res = await fetch('/api/opportunities');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const liveList: Opportunity[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.opportunities)
          ? data.opportunities
          : [];
      if (liveList.length > 0) {
        const merged = liveList.map((o) =>
          o.coverUrl ? o : { ...o, coverUrl: cachedCovers.get(o.id) || null }
        );
        setRawOpps(merged);
      }
      if (data?.meta) {
        setSyncMeta(data.meta as SyncMeta);
        setSyncedAt(data.meta.lastSyncedIso || liveList[0]?.syncedAtIso || null);
      }
    } catch (err) {
      if (cachedCovers.size === 0) {
        setLoadError(
          err instanceof Error ? err.message : 'Unable to reach station timetable.'
        );
      }
    } finally {
      setLoadingOpps(false);
    }
  }, []);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  // Auto-prune expired or non-free listings every 5 minutes while open (and immediately on mount)
  useEffect(() => {
    const pruneStore = () => {
      const nowMs = Date.now();
      setNowTick(nowMs);
      setStore((prev) => {
        const cleanedSubs = prev.submissions.filter((s) => {
          const isFree = /^\s*(free|0|₹\s*0|rs\.?\s*0)\b/i.test((s.entryFee || 'free').trim());
          if (!isFree) return false;
          if (!s.deadline) return true;
          const dMs = /^\d{4}-\d{2}-\d{2}$/.test(s.deadline.trim())
            ? new Date(`${s.deadline.trim()}T23:59:59+05:30`).getTime()
            : new Date(s.deadline).getTime();
          return Number.isNaN(dMs) || dMs >= nowMs;
        });
        if (cleanedSubs.length === prev.submissions.length) return prev;
        return { ...prev, submissions: cleanedSubs };
      });
    };
    pruneStore();
    const timer = window.setInterval(pruneStore, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const registerClerkSignOut = useCallback((fn: () => Promise<void>) => {
    clerkSignOutRef.current = fn;
  }, []);

  const handleClerkSignedIn = useCallback((u: ClerkSyncUser) => {
    setNonMvgrEmail(null);
    setAuthOpen(false);
    setStore((prev) => {
      const exists = prev.profiles.some((p) => p.id === u.id);
      if (exists && prev.currentUserId === u.id) return prev;
      return {
        ...prev,
        currentUserId: u.id,
        profiles: exists
          ? prev.profiles
          : [
              ...prev.profiles,
              makeDefaultPass(u.id, u.email, u.name, { avatarUrl: u.avatarUrl }),
            ],
      };
    });
  }, []);

  const handleClerkRejected = useCallback((email: string) => {
    setNonMvgrEmail(email);
    setAuthOpen(false);
    setStore((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const handleClerkSignedOut = useCallback(() => {
    setNonMvgrEmail(null);
    setStore((prev) => (prev.currentUserId ? { ...prev, currentUserId: null } : prev));
  }, []);

  const currentUser = useMemo(
    () => store.profiles.find((p) => p.id === store.currentUserId) || null,
    [store.profiles, store.currentUserId]
  );

  // Strict ZeroFee policy: ONLY verified ₹0 free & still-open (deadline not passed) listings enter the app
  const destinations = useMemo<Destination[]>(() => {
    const live = rawOpps.map((o, idx) => adaptOpportunityToDestination(o, idx));
    const submitted = store.submissions.map((s, idx) =>
      adaptSubmissionToDestination(s, idx)
    );
    return [...submitted, ...live].filter((d) => {
      if (!d.isFree || !d.isOpen) return false;
      if (d.deadlineIso) {
        const endMs = /^\d{4}-\d{2}-\d{2}$/.test(d.deadlineIso.trim())
          ? new Date(`${d.deadlineIso.trim()}T23:59:59+05:30`).getTime()
          : new Date(d.deadlineIso).getTime();
        if (!Number.isNaN(endMs) && endMs < nowTick) return false;
      }
      return true;
    });
  }, [rawOpps, store.submissions, nowTick]);

  const hackathons = useMemo(
    () => destinations.filter((d) => d.isHackathon),
    [destinations]
  );

  const savedSet = useMemo(() => new Set(store.savedIds), [store.savedIds]);
  const registeredSet = useMemo(() => new Set(store.registeredIds), [store.registeredIds]);

  const matches = useMemo(
    () => (currentUser ? matchBuilders(currentUser, store.profiles) : []),
    [currentUser, store.profiles]
  );

  const myNotifications = useMemo(
    () =>
      store.notifications
        .filter((n) => !currentUser || n.userId === currentUser.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [store.notifications, currentUser]
  );

  const unreadNotifications = useMemo(
    () => myNotifications.filter((n) => !n.read).length,
    [myNotifications]
  );

  const unreadMessages = useMemo(
    () =>
      currentUser
        ? store.messages.filter((m) => m.recipientId === currentUser.id && !m.read).length
        : 0,
    [store.messages, currentUser]
  );

  const pushNotif = useCallback(
    (
      prev: HackStationState,
      item: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>
    ): NotificationItem[] => [
      {
        ...item,
        id: newId('notif'),
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev.notifications,
    ],
    []
  );

  // Navigation handler
  const navigate = useCallback((view: StationView) => {
    setActiveView(view);
    if (view !== 'hackathons') setInitialHackathonTag('');
    if (view !== 'crew') setPreselectedHackathonId(null);
    window.scrollTo({ top: 0 });
  }, []);

  // MVGR-exclusive auth handler (Clerk handles real auth when configured; local fallback enforces @mvgrce.edu.in)
  async function handleAuth(
    mode: 'signin' | 'signup',
    email: string,
    _password: string,
    name: string,
    meta?: { branch: string; year: string }
  ): Promise<string | null> {
    if (!isMvgrEmail(email)) {
      return `MVGR College students only — please use your @${MVGR_DOMAIN} email address.`;
    }

    // Local browser session fallback (until VITE_CLERK_PUBLISHABLE_KEY is added on Vercel)
    if (mode === 'signin') {
      const existing = store.profiles.find(
        (p) => p.email.toLowerCase() === email.toLowerCase()
      );
      if (!existing) {
        return 'No local MVGR Travel Pass found for that email. Switch to Sign Up to create one.';
      }
      setStore((prev) => ({ ...prev, currentUserId: existing.id }));
      toast(`Signed in as ${existing.name}.`, 'success');
      return null;
    }

    const exists = store.profiles.find(
      (p) => p.email.toLowerCase() === email.toLowerCase()
    );
    if (exists) {
      setStore((prev) => ({ ...prev, currentUserId: exists.id }));
      toast(`Welcome back, ${exists.name}.`, 'success');
      return null;
    }

    const uid = newId('usr');
    const pass = makeDefaultPass(uid, email, name, meta);
    setStore((prev) => ({
      ...prev,
      currentUserId: uid,
      profiles: [...prev.profiles, pass],
      notifications: pushNotif(prev, {
        userId: uid,
        kind: 'submission',
        title: 'MVGR Travel Pass issued',
        body: 'Complete your skills & branch preferences to find cross-branch teammates.',
        linkView: 'profile',
      }),
    }));
    toast('MVGR Travel Pass issued. Complete your skills to match!', 'success');
    setActiveView('profile');
    return null;
  }

  async function handleSignOut() {
    if (isClerkConfigured && clerkSignOutRef.current) {
      await clerkSignOutRef.current();
    }
    setNonMvgrEmail(null);
    setStore((prev) => ({ ...prev, currentUserId: null }));
    setActiveView('station');
    toast('Signed out.');
  }

  function handleSaveProfile(updated: TravelPass) {
    setStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
    }));
    toast('Travel Pass saved.', 'success');
  }

  function handleToggleSave(id: string) {
    setStore((prev) => {
      const has = prev.savedIds.includes(id);
      toast(has ? 'Removed from saved tickets.' : 'Ticket saved to My Tickets.');
      return {
        ...prev,
        savedIds: has ? prev.savedIds.filter((x) => x !== id) : [...prev.savedIds, id],
      };
    });
  }

  function handleToggleRegistered(id: string) {
    setStore((prev) => {
      const has = prev.registeredIds.includes(id);
      toast(
        has ? 'Unmarked registration.' : 'Ticket marked as Registered!',
        has ? 'default' : 'success'
      );
      return {
        ...prev,
        registeredIds: has
          ? prev.registeredIds.filter((x) => x !== id)
          : [...prev.registeredIds, id],
      };
    });
  }

  function handleCreateCrew(data: Omit<Crew, 'id' | 'ownerId' | 'memberIds' | 'createdAt'>) {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const crew: Crew = {
      ...data,
      id: newId('crew'),
      ownerId: currentUser.id,
      memberIds: [currentUser.id],
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      crews: [crew, ...prev.crews],
      notifications: pushNotif(prev, {
        userId: currentUser.id,
        kind: 'accepted',
        title: `Crew "${crew.name}" commissioned`,
        body: `${crew.maxSize - 1} open seats ready for boarding.`,
        linkView: 'crew',
      }),
    }));
    toast(`Crew "${crew.name}" launched!`, 'success');
  }

  function handleRequestJoin(crewId: string, message: string) {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const crew = store.crews.find((c) => c.id === crewId);
    if (!crew) return;
    setStore((prev) => ({
      ...prev,
      requests: [
        {
          id: newId('req'),
          crewId,
          kind: 'request',
          senderId: currentUser.id,
          receiverId: crew.ownerId,
          message,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
        ...prev.requests,
      ],
      notifications: pushNotif(prev, {
        userId: crew.ownerId,
        kind: 'request',
        title: `Join request for ${crew.name}`,
        body: `${currentUser.name} requested to board your crew.`,
        linkView: 'crew',
      }),
    }));
    toast('Join request sent.', 'success');
  }

  function handleInviteUser(crewId: string, userId: string, message: string) {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const crew = store.crews.find((c) => c.id === crewId);
    if (!crew) return;
    setStore((prev) => ({
      ...prev,
      requests: [
        {
          id: newId('inv'),
          crewId,
          kind: 'invite',
          senderId: currentUser.id,
          receiverId: userId,
          message,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
        ...prev.requests,
      ],
      notifications: pushNotif(prev, {
        userId,
        kind: 'invite',
        title: `Crew invitation: ${crew.name}`,
        body: `${currentUser.name} invited you to join ${crew.name}.`,
        linkView: 'crew',
      }),
    }));
    toast('Invitation sent.', 'success');
  }

  function handleRespondRequest(
    requestId: string,
    status: 'accepted' | 'declined' | 'withdrawn'
  ) {
    setStore((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target) return prev;
      let nextCrews = prev.crews;
      if (status === 'accepted') {
        const joinerId = target.kind === 'request' ? target.senderId : target.receiverId;
        nextCrews = prev.crews.map((c) => {
          if (c.id !== target.crewId) return c;
          if (c.memberIds.includes(joinerId) || c.memberIds.length >= c.maxSize) return c;
          return { ...c, memberIds: [...c.memberIds, joinerId] };
        });
      }
      return {
        ...prev,
        crews: nextCrews,
        requests: prev.requests.map((r) =>
          r.id === requestId ? { ...r, status } : r
        ),
        notifications: pushNotif(prev, {
          userId: target.senderId,
          kind: status === 'accepted' ? 'accepted' : 'declined',
          title: `Crew ${target.kind} ${status}`,
          body: status === 'accepted' ? 'Welcome aboard!' : 'Status updated.',
          linkView: 'crew',
        }),
      };
    });
    toast(`Request ${status}.`);
  }

  function handleLeaveCrew(crewId: string) {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      crews: prev.crews.map((c) =>
        c.id === crewId
          ? { ...c, memberIds: c.memberIds.filter((id) => id !== currentUser.id) }
          : c
      ),
    }));
    toast('You left the crew.');
  }

  function handleRemoveMember(crewId: string, memberId: string) {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      crews: prev.crews.map((c) =>
        c.id === crewId && c.ownerId === currentUser.id
          ? { ...c, memberIds: c.memberIds.filter((id) => id !== memberId) }
          : c
      ),
    }));
    toast('Member removed.');
  }

  function handleConnect(userId: string) {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    if (userId === currentUser.id) return;
    const exists = store.connections.some(
      (c) =>
        (c.requesterId === currentUser.id && c.receiverId === userId) ||
        (c.receiverId === currentUser.id && c.requesterId === userId)
    );
    if (exists) {
      toast('Connection request already exists.');
      return;
    }
    setStore((prev) => ({
      ...prev,
      connections: [
        {
          id: newId('conn'),
          requesterId: currentUser.id,
          receiverId: userId,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
        ...prev.connections,
      ],
      notifications: pushNotif(prev, {
        userId,
        kind: 'connection',
        title: 'New connection request',
        body: `${currentUser.name} wants to connect.`,
        linkView: 'community',
      }),
    }));
    toast('Connection request sent.', 'success');
  }

  function handleRespondConnection(connectionId: string, status: 'accepted' | 'declined') {
    setStore((prev) => ({
      ...prev,
      connections: prev.connections.map((c) =>
        c.id === connectionId ? { ...c, status } : c
      ),
    }));
    toast(`Connection ${status}.`);
  }

  function handleSendDM(recipientId: string, body: string) {
    if (!currentUser) return;
    if (!canMessageUser(currentUser.id, recipientId, store.connections, store.crews)) {
      toast('Connect or share a crew to message this builder.', 'error');
      return;
    }
    setStore((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: newId('msg'),
          senderId: currentUser.id,
          recipientId,
          crewId: null,
          body,
          read: false,
          createdAt: new Date().toISOString(),
        },
      ],
      notifications: pushNotif(prev, {
        userId: recipientId,
        kind: 'message',
        title: `Message from ${currentUser.name}`,
        body: body.slice(0, 80),
        linkView: 'inbox',
      }),
    }));
  }

  function handleSendCrewMessage(crewId: string, body: string) {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: newId('cmsg'),
          senderId: currentUser.id,
          recipientId: null,
          crewId,
          body,
          read: true,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }

  function handleSubmitEvent(
    sub: Omit<EventSubmission, 'id' | 'submittedBy' | 'status' | 'createdAt'>
  ) {
    const isFree = /^\s*(free|0|₹\s*0|rs\.?\s*0)\b/i.test((sub.entryFee || 'free').trim());
    if (!isFree) {
      toast('Only ₹0 free events are allowed on HackStation.', 'error');
      return;
    }
    if (sub.deadline) {
      const dMs = /^\d{4}-\d{2}-\d{2}$/.test(sub.deadline.trim())
        ? new Date(`${sub.deadline.trim()}T23:59:59+05:30`).getTime()
        : new Date(sub.deadline).getTime();
      if (!Number.isNaN(dMs) && dMs < Date.now()) {
        toast('Cannot submit an event whose deadline has already passed.', 'error');
        return;
      }
    }
    const submittedBy = currentUser?.id || 'guest';
    const created: EventSubmission = {
      ...sub,
      entryFee: 'Free (₹0)',
      id: newId('sub'),
      submittedBy,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      submissions: [created, ...prev.submissions],
      notifications: currentUser
        ? pushNotif(prev, {
            userId: currentUser.id,
            kind: 'submission',
            title: `Event submitted: ${created.title}`,
            body: 'Status: pending review. Visible in your station timetable.',
            linkView: 'tickets',
          })
        : prev.notifications,
    }));
    toast(`"${created.title}" submitted for boarding.`, 'success');
  }

  function handleMarkAllRead() {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0a0a0a] text-white">
      <div className="hs-grain" aria-hidden="true" />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Navbar
        activeView={activeView}
        onNavigate={navigate}
        currentUser={currentUser}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenSubmit={() => setSubmitOpen(true)}
      />

      {destinations.length > 0 && (
        <DepartureTicker destinations={destinations} onSelect={setDetailDest} />
      )}

      {isClerkConfigured && (
        <ClerkBridge
          onSignedIn={handleClerkSignedIn}
          onRejectedNonMvgr={handleClerkRejected}
          onSignedOut={handleClerkSignedOut}
          registerSignOut={registerClerkSignOut}
        />
      )}

      {nonMvgrEmail && (
        <div className="border-b-2 border-[#FFD400] bg-[#1a1600] px-4 py-3 text-center text-[13px] text-white" role="alert">
          <strong className="text-[#FFD400]">MVGR Students Only:</strong> Signed in as{' '}
          <span className="font-mono-num">{nonMvgrEmail}</span>. Please sign out and use your{' '}
          <strong className="text-[#FFD400]">@{MVGR_DOMAIN}</strong> university email.{' '}
          <button
            type="button"
            onClick={handleSignOut}
            className="ml-2 rounded bg-[#FFD400] px-2.5 py-1 text-[11px] font-bold uppercase text-[#0a0a0a] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      )}

      <main id="main-content" className="relative z-0 flex-1">
        {loadingOpps && rawOpps.length === 0 ? (
          <div className="station-container py-24 text-center">
            <div className="mx-auto inline-flex items-center gap-3 rounded-xl border border-[#2a2a2a] bg-[#141414] px-6 py-4 text-white">
              <RefreshCw className="h-5 w-5 animate-spin text-[#FFD400]" aria-hidden="true" />
              <span className="font-display text-[17px] font-bold uppercase tracking-wider">
                Loading live station departures…
              </span>
            </div>
          </div>
        ) : loadError && rawOpps.length === 0 ? (
          <div className="station-container py-20 text-center">
            <div className="mx-auto max-w-md rounded-xl border border-[#2a2a2a] bg-[#141414] p-8 text-white">
              <AlertCircle className="mx-auto h-7 w-7 text-[#FFD400]" aria-hidden="true" />
              <h1 className="mt-3 font-display text-[24px] font-bold uppercase">
                Timetable Offline
              </h1>
              <p className="mt-1 text-[13px] text-[#a3a3a3]">
                Could not load live hackathons ({loadError}).
              </p>
              <button
                type="button"
                onClick={fetchOpportunities}
                className="rail-btn-primary mt-5 px-5 py-2.5 text-[12px] uppercase cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeView === 'station' && (
              <StationHome
                destinations={destinations}
                syncMeta={syncMeta}
                profiles={store.profiles}
                matches={matches}
                savedIds={savedSet}
                registeredIds={registeredSet}
                onToggleSave={handleToggleSave}
                onOpenDetail={setDetailDest}
                onNavigate={navigate}
                onOpenProfile={setPublicProfile}
                onOpenAuth={() => setAuthOpen(true)}
                onSelectCategory={(tag) => {
                  setInitialHackathonTag(tag);
                  setActiveView('hackathons');
                  window.scrollTo({ top: 0 });
                }}
              />
            )}

            {activeView === 'hackathons' && (
              <HackathonsView
                destinations={destinations}
                savedIds={savedSet}
                registeredIds={registeredSet}
                initialTag={initialHackathonTag}
                onToggleSave={handleToggleSave}
                onOpenDetail={setDetailDest}
              />
            )}

            {activeView === 'events' && (
              <EventsView
                destinations={destinations}
                savedIds={savedSet}
                registeredIds={registeredSet}
                onToggleSave={handleToggleSave}
                onOpenDetail={setDetailDest}
              />
            )}

            {activeView === 'crew' && (
              <CrewView
                currentUser={currentUser}
                profiles={store.profiles}
                crews={store.crews}
                requests={store.requests}
                matches={matches}
                hackathons={hackathons}
                preselectedHackathonId={preselectedHackathonId}
                onOpenAuth={() => setAuthOpen(true)}
                onOpenProfile={setPublicProfile}
                onCreateCrew={handleCreateCrew}
                onRequestJoin={handleRequestJoin}
                onInviteUser={handleInviteUser}
                onRespondRequest={handleRespondRequest}
                onLeaveCrew={handleLeaveCrew}
                onRemoveMember={handleRemoveMember}
              />
            )}

            {activeView === 'community' && (
              <CommunityView
                currentUser={currentUser}
                profiles={store.profiles}
                crews={store.crews}
                connections={store.connections}
                messages={store.messages}
                onOpenProfile={setPublicProfile}
                onConnect={handleConnect}
                onRespondConnection={handleRespondConnection}
                onSendCrewMessage={handleSendCrewMessage}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}

            {activeView === 'tickets' && (
              <MyTicketsView
                currentUser={currentUser}
                destinations={destinations}
                savedIds={savedSet}
                registeredIds={registeredSet}
                crews={store.crews}
                requests={store.requests}
                connections={store.connections}
                messages={store.messages}
                submissions={store.submissions}
                onToggleSave={handleToggleSave}
                onOpenDetail={setDetailDest}
                onNavigate={navigate}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}

            {activeView === 'inbox' && (
              <InboxView
                currentUser={currentUser}
                profiles={store.profiles}
                connections={store.connections}
                crews={store.crews}
                messages={store.messages}
                initialRecipientId={initialRecipientId}
                onSendDM={handleSendDM}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}

            {activeView === 'profile' &&
              (currentUser ? (
                <ProfileEditorView
                  profile={currentUser}
                  onSave={handleSaveProfile}
                  onSignOut={handleSignOut}
                />
              ) : (
                <div className="station-container py-16 text-center">
                  <div className="mx-auto max-w-md rounded-xl border border-[#2a2a2a] bg-[#141414] p-8 text-white">
                    <h1 className="font-display text-[24px] font-bold uppercase">
                      No Active Travel Pass
                    </h1>
                    <p className="mt-2 text-[13px] text-[#a3a3a3]">
                      Sign in or issue a Travel Pass to edit your builder profile.
                    </p>
                    <button
                      type="button"
                      onClick={() => setAuthOpen(true)}
                      className="rail-btn-primary mt-5 px-5 py-2.5 text-[12px] uppercase cursor-pointer"
                    >
                      Sign In / Join
                    </button>
                  </div>
                </div>
              ))}
          </>
        )}
      </main>

      {/* Twin Railway Track Divider + Rich Multi-Column Footer */}
      <div className="mt-auto pt-8">
        <div className="rail-track-divider" aria-hidden="true" />
        <footer className="bg-[#0a0a0a] text-white">
          <div className="station-container py-12">
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-12 md:gap-8">
              <div className="col-span-2 md:col-span-4">
                <div className="inline-flex items-center rounded-md border-2 border-[#FFD400] px-3 py-1.5">
                  <span className="font-display text-[22px] font-extrabold uppercase leading-none text-white">
                    HACK
                  </span>
                  <span className="font-display text-[22px] font-extrabold uppercase leading-none text-[#FFD400]">
                    STATION
                  </span>
                </div>
                <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-[#b5b0a5]">
                  Every free hackathon, internship, quiz, and coding contest in one station — auto-synced daily and pruned when deadlines close.
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <div className="barcode-strip-light" aria-hidden="true" />
                  <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[#FFD400]">
                    {isClerkConfigured ? 'CLERK AUTH LIVE · MVGR' : 'MVGR EXCLUSIVE · @' + MVGR_DOMAIN}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2">
                <p className="inline-flex items-center gap-2 font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400]">
                  <span className="footer-num-badge">1</span> Explore
                </p>
                <ul className="mt-3 space-y-2 text-[13px]">
                  {(
                    [
                      ['station', 'Station Home'],
                      ['hackathons', 'All Hackathons'],
                      ['events', 'Internships & Events'],
                      ['tickets', 'Saved & Tickets'],
                    ] as [StationView, string][]
                  ).map(([id, label]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => navigate(id)}
                        className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-2">
                <p className="inline-flex items-center gap-2 font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400]">
                  <span className="footer-num-badge">2</span> Themes
                </p>
                <ul className="mt-3 space-y-2 text-[13px]">
                  {['AI / ML', 'Web Dev', 'Web3', 'FinTech', 'Cybersecurity'].map((theme) => (
                    <li key={theme}>
                      <button
                        type="button"
                        onClick={() => {
                          setInitialHackathonTag(theme.split(' ')[0].toLowerCase());
                          setActiveView('hackathons');
                          window.scrollTo({ top: 0 });
                        }}
                        className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                      >
                        {theme}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-2">
                <p className="inline-flex items-center gap-2 font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400]">
                  <span className="footer-num-badge">3</span> Community
                </p>
                <ul className="mt-3 space-y-2 text-[13px]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('crew')}
                      className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                    >
                      Team Finder
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('community')}
                      className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                    >
                      Discussions
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('inbox')}
                      className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                    >
                      Private Inbox
                    </button>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-2">
                <p className="inline-flex items-center gap-2 font-display text-[14px] font-bold uppercase tracking-wider text-[#FFD400]">
                  <span className="footer-num-badge">4</span> Station
                </p>
                <ul className="mt-3 space-y-2 text-[13px]">
                  <li>
                    <button
                      type="button"
                      onClick={() => setSubmitOpen(true)}
                      className="text-left text-[#c7c3ba] hover:text-[#FFD400] cursor-pointer"
                    >
                      Submit an Event
                    </button>
                  </li>
                  <li>
                    <span className="text-[12px] text-[#b5b0a5]">₹0 Free Enforced</span>
                  </li>
                  {syncedAt && (
                    <li className="pt-1 font-mono-num text-[11px] text-[#b5b0a5]">
                      Synced {new Date(syncedAt).toLocaleDateString('en-IN')}
                    </li>
                  )}
                </ul>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#202020] pt-5">
              <div className="flex items-center gap-3">
                <ChooMascot size={42} mood="happy" />
                <p className="text-[12px] text-[#c7c3ba]">
                  Made for dreamers &amp; late-night builders — <span className="font-semibold text-[#FFD400]">every train departs free (₹0)</span>.
                </p>
              </div>
              <p className="font-mono-num text-[11px] text-[#a3a3a3]">
                ALL ABOARD · HACKSTATION CENTRAL
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Modals & Drawers */}
      <DestinationDetailModal
        destination={detailDest}
        saved={detailDest ? savedSet.has(detailDest.id) : false}
        registered={detailDest ? registeredSet.has(detailDest.id) : false}
        onClose={() => setDetailDest(null)}
        onToggleSave={handleToggleSave}
        onToggleRegistered={handleToggleRegistered}
        onFindCrew={(d) => {
          setPreselectedHackathonId(d.id);
          setActiveView('crew');
          window.scrollTo({ top: 0 });
        }}
      />

      <PublicProfileModal
        profile={publicProfile}
        canMsg={
          publicProfile
            ? canMessageUser(
                currentUser?.id || null,
                publicProfile.id,
                store.connections,
                store.crews
              )
            : false
        }
        isSelf={Boolean(publicProfile && currentUser && publicProfile.id === currentUser.id)}
        onClose={() => setPublicProfile(null)}
        onConnect={handleConnect}
        onMessage={(uid) => {
          setInitialRecipientId(uid);
          setActiveView('inbox');
          window.scrollTo({ top: 0 });
        }}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSubmitAuth={handleAuth}
      />

      <SubmitEventModal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmitEvent={handleSubmitEvent}
      />

      <NotificationsDrawer
        open={notifOpen}
        notifications={myNotifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={handleMarkAllRead}
        onNavigate={navigate}
      />

      <CommandPalette
        open={paletteOpen}
        destinations={destinations}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onOpenDetail={setDetailDest}
        onOpenSubmit={() => setSubmitOpen(true)}
      />

      {/* Station Toast Bar */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`border-2 border-[#111111] px-4 py-2.5 font-display text-[12px] font-bold uppercase tracking-wide ${
                t.tone === 'error'
                  ? 'bg-[#D94135] text-white'
                  : t.tone === 'success'
                    ? 'bg-[#FFD600] text-[#111111]'
                    : 'bg-[#111111] text-white'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
