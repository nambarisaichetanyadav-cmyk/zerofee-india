import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, LogOut, Plus, Search, ShieldCheck, Sparkles, Trash2, UserPlus, X } from 'lucide-react';
import { MVGR_BRANCHES, MVGR_DOMAIN, MVGR_YEARS, shortBranch } from '../../lib/mvgr';
import type {
  Crew,
  CrewRequest,
  Destination,
  ExperienceLevel,
  MatchResult,
  TravelPass,
} from '../../types/hackstation';

interface CrewViewProps {
  currentUser: TravelPass | null;
  profiles: TravelPass[];
  crews: Crew[];
  requests: CrewRequest[];
  matches: MatchResult[];
  hackathons: Destination[];
  preselectedHackathonId?: string | null;
  onOpenAuth: () => void;
  onOpenProfile: (p: TravelPass) => void;
  onCreateCrew: (data: {
    name: string;
    description: string;
    logoUrl: string;
    hackathonId: string | null;
    hackathonTitle: string;
    requiredSkills: string[];
    preferredBranches: string[];
    maxSize: number;
    visibility: 'public' | 'invite_only';
  }) => void;
  onRequestJoin: (crewId: string, message: string) => void;
  onInviteUser: (crewId: string, userId: string, message: string) => void;
  onRespondRequest: (requestId: string, status: 'accepted' | 'declined' | 'withdrawn') => void;
  onLeaveCrew: (crewId: string) => void;
  onRemoveMember: (crewId: string, memberId: string) => void;
}

type CrewTab = 'match' | 'crews' | 'builders' | 'create' | 'requests';

export function CrewView({
  currentUser,
  profiles,
  crews,
  requests,
  matches,
  hackathons,
  preselectedHackathonId,
  onOpenAuth,
  onOpenProfile,
  onCreateCrew,
  onRequestJoin,
  onInviteUser,
  onRespondRequest,
  onLeaveCrew,
  onRemoveMember,
}: CrewViewProps) {
  const [tab, setTab] = useState<CrewTab>(preselectedHackathonId ? 'crews' : 'match');
  const [query, setQuery] = useState('');
  const [expFilter, setExpFilter] = useState<'all' | ExperienceLevel>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [minHours, setMinHours] = useState(0);
  const [inviteTarget, setInviteTarget] = useState<string>('');
  const [selectedCrewForInvite, setSelectedCrewForInvite] = useState<string>('');
  const [copiedCrewId, setCopiedCrewId] = useState<string | null>(null);

  // Create Crew form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [hackathonId, setHackathonId] = useState(preselectedHackathonId || '');
  const [preferredBranches, setPreferredBranches] = useState<string[]>([]);

  useEffect(() => {
    if (preselectedHackathonId) {
      setHackathonId(preselectedHackathonId);
      setTab('create');
    }
  }, [preselectedHackathonId]);
  const [requiredSkills, setRequiredSkills] = useState('');
  const [maxSize, setMaxSize] = useState(4);
  const [visibility, setVisibility] = useState<'public' | 'invite_only'>('public');
  const [formError, setFormError] = useState<string | null>(null);

  const myCrews = useMemo(
    () => (currentUser ? crews.filter((c) => c.ownerId === currentUser.id) : []),
    [crews, currentUser]
  );

  const filteredBuilders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((p) => {
      if (currentUser && p.id === currentUser.id) return false;
      if (expFilter !== 'all' && p.experienceLevel !== expFilter) return false;
      if (branchFilter !== 'all' && p.branch !== branchFilter) return false;
      if (yearFilter !== 'all' && p.year !== yearFilter) return false;
      if (minHours > 0 && p.availableHours < minHours) return false;
      if (!q) return true;
      return `${p.name} ${p.branch || ''} ${p.year || ''} ${p.college} ${p.location} ${p.skills.join(' ')} ${p.interests.join(' ')} ${p.preferredTech.join(' ')} ${p.preferredThemes.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [profiles, currentUser, expFilter, branchFilter, yearFilter, minHours, query]);

  const filteredCrews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return crews.filter((c) => {
      if (c.visibility === 'invite_only' && currentUser && c.ownerId !== currentUser.id && !c.memberIds.includes(currentUser.id)) {
        return false;
      }
      if (!q) return true;
      return `${c.name} ${c.description} ${c.hackathonTitle} ${c.requiredSkills.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [crews, currentUser, query]);

  const myRequests = useMemo(() => {
    if (!currentUser) return [];
    return requests.filter(
      (r) =>
        r.senderId === currentUser.id ||
        r.receiverId === currentUser.id ||
        crews.some((c) => c.id === r.crewId && c.ownerId === currentUser.id)
    );
  }, [requests, currentUser, crews]);

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    if (!name.trim()) {
      setFormError('Enter a crew name.');
      return;
    }
    setFormError(null);
    const chosenHack = hackathons.find((h) => h.id === hackathonId);
    onCreateCrew({
      name: name.trim(),
      description: description.trim(),
      logoUrl: logoUrl.trim(),
      hackathonId: chosenHack?.id || null,
      hackathonTitle: chosenHack?.title || '',
      requiredSkills: requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredBranches,
      maxSize: Math.max(2, Math.min(10, Number(maxSize) || 4)),
      visibility,
    });
    setName('');
    setDescription('');
    setLogoUrl('');
    setRequiredSkills('');
    setPreferredBranches([]);
    setTab('crews');
  }

  return (
    <div className="station-container py-10">
      <div className="border-b-2 border-[#2f2f2f] pb-5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFD400]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          MVGR College Exclusive · Cross-Branch Team Builder (@{MVGR_DOMAIN})
        </p>
        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-[32px] font-bold uppercase tracking-tight text-white sm:text-[40px]">
            Find Your MVGR Crew
          </h1>
          <button
            type="button"
            onClick={() => (currentUser ? setTab('create') : onOpenAuth())}
            className="rail-btn-primary inline-flex h-10 items-center gap-1.5 px-4 text-[12px] uppercase tracking-wider cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create a Crew
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'match', label: 'Recommended Matches' },
            { id: 'crews', label: `Browse Crews (${filteredCrews.length})` },
            { id: 'builders', label: `Builders (${filteredBuilders.length})` },
            { id: 'create', label: 'Create Crew' },
            { id: 'requests', label: `Requests & Invites (${myRequests.filter((r) => r.status === 'pending').length})` },
          ] as { id: CrewTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-2 border-[#2f2f2f] px-3.5 py-2 font-display text-[12px] font-bold uppercase tracking-wide cursor-pointer ${
              tab === t.id ? 'bg-[#FFD400] text-[#0a0a0a] border-[#FFD400]' : 'bg-[#141414] text-white hover:border-[#FFD400] hover:text-[#FFD400]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!currentUser && tab !== 'crews' && tab !== 'builders' && (
        <div className="mt-6 flex flex-col gap-3 border-2 border-[#FFD400] bg-[#141414] p-5 sm:flex-row sm:items-center sm:justify-between text-white">
          <div>
            <p className="font-display text-[16px] font-bold uppercase text-[#FFD400]">
              Sign in with your @{MVGR_DOMAIN} email to build MVGR teams
            </p>
            <p className="mt-0.5 text-[13px] text-[#d4d4d4]">
              Create a team, invite classmates from CSE, CSM, CSD, ECE, EEE, MECH, CIVIL, CHEM, IT &amp; MBA, and get matched with complementary skills &amp; branches.
            </p>
          </div>
          <button type="button" onClick={onOpenAuth} className="rail-btn-primary shrink-0 px-5 py-2.5 text-[12px] uppercase cursor-pointer">
            Sign In (@{MVGR_DOMAIN})
          </button>
        </div>
      )}

      {/* Search & Filters for match/crews/builders */}
      {(tab === 'crews' || tab === 'builders') && (
        <div className="mt-6 grid grid-cols-1 gap-2 border-2 border-[#2f2f2f] bg-[#141414] p-4 sm:grid-cols-2 lg:grid-cols-5 text-white">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a3a3]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, tech, themes, crew…"
              className="h-9 w-full border border-[#2f2f2f] pl-9 pr-3 text-[13px]"
            />
          </div>
          {tab === 'builders' && (
            <>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="h-9 border border-[#2f2f2f] bg-[#0e0e0e] px-2 text-[12px] text-white"
                aria-label="Filter by MVGR branch"
              >
                <option value="all">All MVGR branches</option>
                {MVGR_BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="h-9 border border-[#2f2f2f] bg-[#0e0e0e] px-2 text-[12px] text-white"
                aria-label="Filter by year"
              >
                <option value="all">All years</option>
                {MVGR_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <select
                  value={expFilter}
                  onChange={(e) => setExpFilter(e.target.value as 'all' | ExperienceLevel)}
                  className="h-9 flex-1 border border-[#2f2f2f] bg-[#0e0e0e] px-2 text-[12px] text-white"
                  aria-label="Filter experience"
                >
                  <option value="all">All exp</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Veteran">Veteran</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={minHours || ''}
                  onChange={(e) => setMinHours(Number(e.target.value) || 0)}
                  placeholder="Hrs+"
                  className="h-9 w-16 border border-[#2f2f2f] bg-[#0e0e0e] px-2 text-[12px] text-white"
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: MATCHING */}
      {tab === 'match' && (
        <div className="mt-6">
          {matches.length === 0 ? (
            <div className="border-2 border-[#2f2f2f] bg-[#141414] p-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-white" aria-hidden="true" />
              <h2 className="mt-3 font-display text-[18px] font-bold uppercase">
                No complementary builders registered yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-[#a3a3a3]">
                HackStation never shows fake participant profiles. Once real builders issue Travel Passes with their skills, complementary matches appear right here (rewarding missing skills, shared themes, and compatible hours).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((m) => (
                <article key={m.pass.id} className="border-2 border-[#2f2f2f] bg-[#141414] p-5 flex flex-col text-white">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[17px] font-bold text-white">{m.pass.name}</h3>
                      <p className="text-[12px] text-[#a3a3a3]">
                        {m.pass.branch ? `${shortBranch(m.pass.branch)}${m.pass.year ? ` · ${m.pass.year}` : ''}` : m.pass.college || 'MVGR Student'}
                      </p>
                    </div>
                    <span className="border-2 border-[#2f2f2f] bg-[#FFD400] px-2 py-1 font-display text-[13px] font-bold text-[#0a0a0a] tabular-nums">
                      {m.score}% MATCH
                    </span>
                  </div>
                  <p className="mt-3 text-[12px] font-semibold text-[#FFD400]">
                    {m.reasons.join(' • ')}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {m.pass.skills.slice(0, 5).map((s) => (
                      <span key={s} className="border border-[#333333] bg-[#0a0a0a] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex gap-2 pt-4">
                    <button type="button" onClick={() => onOpenProfile(m.pass)} className="rail-btn-ghost flex-1 py-2 text-[11px] uppercase cursor-pointer">
                      View Pass
                    </button>
                    {myCrews.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setInviteTarget(m.pass.id);
                          setSelectedCrewForInvite(myCrews[0].id);
                        }}
                        className="rail-btn-primary flex-1 py-2 text-[11px] uppercase cursor-pointer"
                      >
                        Invite
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: BROWSE CREWS */}
      {tab === 'crews' && (
        <div className="mt-6">
          {filteredCrews.length === 0 ? (
            <div className="border-2 border-[#2f2f2f] bg-[#141414] p-10 text-center">
              <p className="font-display text-[18px] font-bold uppercase">No crews boarding yet</p>
              <p className="mt-1 text-[13px] text-[#a3a3a3]">
                Start the first crew for a hackathon and define the seats you need.
              </p>
              <button type="button" onClick={() => (currentUser ? setTab('create') : onOpenAuth())} className="rail-btn-primary mt-4 px-5 py-2 text-[12px] uppercase cursor-pointer">
                Create a Crew
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCrews.map((crew) => {
                const isMember = currentUser ? crew.memberIds.includes(currentUser.id) : false;
                const isOwner = currentUser ? crew.ownerId === currentUser.id : false;
                const isFull = crew.memberIds.length >= crew.maxSize;
                const pendingReq = currentUser
                  ? requests.find((r) => r.crewId === crew.id && r.senderId === currentUser.id && r.kind === 'request' && r.status === 'pending')
                  : undefined;

                return (
                  <article key={crew.id} className="flex flex-col border-2 border-[#2f2f2f] bg-[#141414] text-white">
                    <div className="flex items-center justify-between border-b-2 border-[#2f2f2f] bg-[#1c1c1c] px-4 py-2.5 text-white">
                      <span className="font-display text-[13px] font-bold uppercase text-[#FFD400] truncate">
                        {crew.name}
                      </span>
                      <span className="shrink-0 bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-bold text-[#0a0a0a] tabular-nums">
                        {crew.memberIds.length}/{crew.maxSize} SEATS
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      {crew.hackathonTitle && (
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#a3a3a3]">
                          Target: {crew.hackathonTitle}
                        </p>
                      )}
                      <p className="mt-1.5 text-[13px] text-[#d4d4d4]">{crew.description || 'Building together for the next departure.'}</p>

                      {/* Capacity bar */}
                      <div className="mt-4">
                        <div className="h-2 w-full border border-[#2f2f2f] bg-[#0a0a0a]">
                          <div
                            className="h-full bg-[#1c1c1c]"
                            style={{ width: `${Math.min(100, (crew.memberIds.length / crew.maxSize) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-[#a3a3a3] tabular-nums">
                          {Math.max(0, crew.maxSize - crew.memberIds.length)} open positions · {crew.visibility === 'public' ? 'Open Boarding' : 'Invite Only'}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {(() => {
                          const uniqueBranches = new Set(
                            crew.memberIds
                              .map((mid) => shortBranch(profiles.find((p) => p.id === mid)?.branch))
                              .filter(Boolean)
                          );
                          return uniqueBranches.size >= 2 ? (
                            <span className="bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0a0a0a]">
                              Cross-Branch · {uniqueBranches.size}
                            </span>
                          ) : null;
                        })()}
                        {(crew.preferredBranches || []).map((b) => (
                          <span key={b} className="border border-[#FFD400]/60 bg-[#FFD400]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#FFD400]">
                            {shortBranch(b)}
                          </span>
                        ))}
                        {crew.requiredSkills.map((s) => (
                          <span key={s} className="border border-[#2f2f2f] bg-[#0a0a0a] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                            Needs: {s}
                          </span>
                        ))}
                      </div>

                      {/* Members list for captain management */}
                      <div className="mt-4 border-t border-[#2a2a2a] pt-2.5 text-[12px]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a]">Boarded Crew</p>
                        <ul className="mt-1 space-y-1">
                          {crew.memberIds.map((mid) => {
                            const mp = profiles.find((p) => p.id === mid);
                            return (
                              <li key={mid} className="flex items-center justify-between gap-2">
                                <span className="truncate font-medium">
                                  {mp?.name || 'Builder'}
                                  {mp?.branch ? <span className="ml-1.5 font-mono-num text-[10px] text-[#FFD400]">{shortBranch(mp.branch)}</span> : null}
                                  {mid === crew.ownerId ? ' (Captain)' : ''}
                                </span>
                                {isOwner && mid !== crew.ownerId && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveMember(crew.id, mid)}
                                    className="text-[#FFD400] hover:underline cursor-pointer"
                                    aria-label="Remove member"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      <div className="mt-auto flex flex-wrap gap-2 pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            const text = `Join my MVGR hackathon crew "${crew.name}"${crew.hackathonTitle ? ` for ${crew.hackathonTitle}` : ''} on HackStation: ${window.location.origin}/?crew=${encodeURIComponent(crew.id)}`;
                            navigator.clipboard?.writeText(text).catch(() => {});
                            setCopiedCrewId(crew.id);
                            window.setTimeout(() => setCopiedCrewId(null), 2000);
                          }}
                          className="rail-btn-ghost inline-flex h-9 items-center gap-1 px-2.5 text-[11px] uppercase cursor-pointer"
                          title="Copy invite link for WhatsApp / class groups"
                        >
                          {copiedCrewId === crew.id ? <Check className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                          <span>{copiedCrewId === crew.id ? 'Copied' : 'Invite Link'}</span>
                        </button>
                        {isMember && !isOwner ? (
                          <button type="button" onClick={() => onLeaveCrew(crew.id)} className="rail-btn-ghost flex-1 py-2 text-[11px] uppercase inline-flex items-center justify-center gap-1 cursor-pointer">
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave Crew
                          </button>
                        ) : isOwner ? (
                          <span className="flex-1 border-2 border-[#2f2f2f] bg-[#1a1a1a] py-2 text-center font-display text-[11px] font-bold uppercase">
                            Your Crew (Captain)
                          </span>
                        ) : pendingReq ? (
                          <button type="button" onClick={() => onRespondRequest(pendingReq.id, 'withdrawn')} className="rail-btn-ghost flex-1 py-2 text-[11px] uppercase cursor-pointer">
                            Withdraw Request
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isFull || crew.visibility === 'invite_only'}
                            onClick={() => (currentUser ? onRequestJoin(crew.id, `I'd love to join ${crew.name}!`) : onOpenAuth())}
                            className="rail-btn-primary flex-1 py-2 text-[11px] uppercase disabled:opacity-50 cursor-pointer"
                          >
                            {isFull ? 'Full' : crew.visibility === 'invite_only' ? 'Invite Only' : 'Request to Join'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: BUILDERS */}
      {tab === 'builders' && (
        <div className="mt-6">
          {filteredBuilders.length === 0 ? (
            <div className="border-2 border-[#2f2f2f] bg-[#141414] p-10 text-center">
              <p className="font-display text-[16px] font-bold uppercase">No builders match</p>
              <p className="mt-1 text-[13px] text-[#a3a3a3]">Real Travel Passes appear here as participants join HackStation.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredBuilders.map((p) => (
                <article key={p.id} className="border-2 border-[#2f2f2f] bg-[#141414] p-4 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-[16px] font-bold">{p.name}</h3>
                    {p.branch && (
                      <span className="shrink-0 bg-[#FFD400] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#0a0a0a]">
                        {shortBranch(p.branch)}{p.year ? ` · ${p.year}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#a3a3a3]">{p.college || p.location || p.experienceLevel}</p>
                  <p className="mt-2 line-clamp-2 text-[12px] text-[#d4d4d4]">{p.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.skills.slice(0, 4).map((s) => (
                      <span key={s} className="border border-[#333333] bg-[#0a0a0a] px-1.5 py-0.5 text-[10px] font-bold uppercase">{s}</span>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => onOpenProfile(p)} className="rail-btn-ghost flex-1 py-1.5 text-[11px] uppercase cursor-pointer">
                      Profile
                    </button>
                    {myCrews.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setInviteTarget(p.id);
                          setSelectedCrewForInvite(myCrews[0].id);
                        }}
                        className="rail-btn-primary inline-flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] uppercase cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Invite
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: CREATE CREW */}
      {tab === 'create' && (
        <form onSubmit={handleCreateSubmit} className="mt-6 max-w-2xl border-2 border-[#2f2f2f] bg-[#141414] p-6 space-y-4 text-white">
          <h2 className="font-display text-[20px] font-bold uppercase border-b-2 border-[#2f2f2f] pb-2">
            Commission a New Crew
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-name" className="mb-1 block text-[11px] font-bold uppercase">Crew name *</label>
              <input id="cr-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Night Express AI" className="h-10 w-full border-2 border-[#2f2f2f] px-3 text-[13px]" />
            </div>
            <div>
              <label htmlFor="cr-size" className="mb-1 block text-[11px] font-bold uppercase">Team size (2–10)</label>
              <input id="cr-size" type="number" min={2} max={10} value={maxSize} onChange={(e) => setMaxSize(Number(e.target.value))} className="h-10 w-full border-2 border-[#2f2f2f] px-3 text-[13px]" />
            </div>
          </div>
          <div>
            <label htmlFor="cr-desc" className="mb-1 block text-[11px] font-bold uppercase">Description</label>
            <textarea id="cr-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you building and who do you need?" className="w-full border-2 border-[#2f2f2f] p-3 text-[13px]" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-hack" className="mb-1 block text-[11px] font-bold uppercase">Target Hackathon</label>
              <select id="cr-hack" value={hackathonId} onChange={(e) => setHackathonId(e.target.value)} className="h-10 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2 text-[13px]">
                <option value="">Open / Any hackathon</option>
                {hackathons.slice(0, 40).map((h) => (
                  <option key={h.id} value={h.id}>{h.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cr-vis" className="mb-1 block text-[11px] font-bold uppercase">Visibility</label>
              <select id="cr-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'invite_only')} className="h-10 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2 text-[13px]">
                <option value="public">Public (accepting join requests)</option>
                <option value="invite_only">Invite only</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-skills" className="mb-1 block text-[11px] font-bold uppercase">Required skills (comma-separated)</label>
              <input id="cr-skills" value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="Backend, UI/UX, ML" className="h-10 w-full border-2 border-[#2f2f2f] bg-[#0e0e0e] px-3 text-[13px]" />
            </div>
            <div>
              <label htmlFor="cr-logo" className="mb-1 block text-[11px] font-bold uppercase">Crew logo URL (optional)</label>
              <input id="cr-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." className="h-10 w-full border-2 border-[#2f2f2f] bg-[#0e0e0e] px-3 text-[13px]" />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase text-[#FFD400]">
              Looking for teammates from branches (leave empty = All MVGR branches)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MVGR_BRANCHES.map((b) => {
                const selected = preferredBranches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() =>
                      setPreferredBranches((prev) =>
                        selected ? prev.filter((x) => x !== b) : [...prev, b]
                      )
                    }
                    className={`rounded border px-2.5 py-1 font-mono-num text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#FFD400] bg-[#FFD400] text-[#0a0a0a]'
                        : 'border-[#333333] bg-[#0e0e0e] text-[#d4d4d4] hover:border-[#FFD400]'
                    }`}
                  >
                    {shortBranch(b)}
                  </button>
                );
              })}
            </div>
          </div>
          {formError && <p className="text-[12px] font-bold text-[#FFD400]">{formError}</p>}
          <button type="submit" className="rail-btn-primary h-11 px-6 text-[13px] uppercase tracking-wider cursor-pointer">
            Launch Crew
          </button>
        </form>
      )}

      {/* TAB: REQUESTS & INVITES */}
      {tab === 'requests' && (
        <div className="mt-6 space-y-3">
          {myRequests.length === 0 ? (
            <div className="border-2 border-[#2f2f2f] bg-[#141414] p-10 text-center text-[13px] text-[#a3a3a3]">
              No pending crew requests or invitations right now.
            </div>
          ) : (
            myRequests.map((req) => {
              const crew = crews.find((c) => c.id === req.crewId);
              const sender = profiles.find((p) => p.id === req.senderId);
              const isIncoming = currentUser
                ? req.receiverId === currentUser.id || (crew?.ownerId === currentUser.id && req.kind === 'request')
                : false;

              return (
                <div key={req.id} className="flex flex-col gap-3 border-2 border-[#2f2f2f] bg-[#141414] p-4 sm:flex-row sm:items-center sm:justify-between text-white">
                  <div>
                    <span className="bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0a0a0a]">
                      {req.kind} · {req.status}
                    </span>
                    <p className="mt-1 font-display text-[15px] font-bold text-white">
                      {crew?.name || 'Crew'} — {sender?.name || 'Builder'}
                    </p>
                    {req.message && <p className="text-[12px] text-[#a3a3a3]">{req.message}</p>}
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      {isIncoming ? (
                        <>
                          <button type="button" onClick={() => onRespondRequest(req.id, 'accepted')} className="inline-flex h-9 items-center gap-1 border-2 border-[#2f2f2f] bg-[#FFD400] text-[#0a0a0a] px-3 text-[11px] font-bold uppercase text-[#0a0a0a] cursor-pointer">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept
                          </button>
                          <button type="button" onClick={() => onRespondRequest(req.id, 'declined')} className="inline-flex h-9 items-center gap-1 border-2 border-[#2f2f2f] bg-[#2a2a2a] px-3 text-[11px] font-bold uppercase text-white cursor-pointer">
                            <X className="h-3.5 w-3.5" aria-hidden="true" /> Decline
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => onRespondRequest(req.id, 'withdrawn')} className="rail-btn-ghost h-9 px-3 text-[11px] uppercase cursor-pointer">
                          Withdraw
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Quick Invite Modal */}
      {inviteTarget && myCrews.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm border-2 border-[#2f2f2f] bg-[#141414] p-5 text-white">
            <h3 className="font-display text-[16px] font-bold uppercase">Invite to Crew</h3>
            <select
              value={selectedCrewForInvite}
              onChange={(e) => setSelectedCrewForInvite(e.target.value)}
              className="mt-3 h-10 w-full border-2 border-[#2f2f2f] px-2 text-[13px]"
            >
              {myCrews.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.memberIds.length}/{c.maxSize})</option>)}
            </select>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setInviteTarget('')} className="rail-btn-ghost px-3 py-1.5 text-[12px] uppercase cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  onInviteUser(selectedCrewForInvite, inviteTarget, 'Join our crew on HackStation!');
                  setInviteTarget('');
                }}
                className="rail-btn-primary px-4 py-1.5 text-[12px] uppercase cursor-pointer"
              >
                Send Invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
