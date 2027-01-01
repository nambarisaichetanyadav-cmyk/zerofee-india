import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, UserPlus, Check, X, LogOut, Trash2, Sparkles } from 'lucide-react';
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
  const [locFilter, setLocFilter] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [minHours, setMinHours] = useState(0);
  const [inviteTarget, setInviteTarget] = useState<string>('');
  const [selectedCrewForInvite, setSelectedCrewForInvite] = useState<string>('');

  // Create Crew form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [hackathonId, setHackathonId] = useState(preselectedHackathonId || '');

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
      if (locFilter && !p.location.toLowerCase().includes(locFilter.toLowerCase())) return false;
      if (collegeFilter && !p.college.toLowerCase().includes(collegeFilter.toLowerCase())) return false;
      if (minHours > 0 && p.availableHours < minHours) return false;
      if (!q) return true;
      return `${p.name} ${p.college} ${p.location} ${p.skills.join(' ')} ${p.interests.join(' ')} ${p.preferredTech.join(' ')} ${p.preferredThemes.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [profiles, currentUser, expFilter, locFilter, collegeFilter, minHours, query]);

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
      maxSize: Math.max(2, Math.min(10, Number(maxSize) || 4)),
      visibility,
    });
    setName('');
    setDescription('');
    setLogoUrl('');
    setRequiredSkills('');
    setTab('crews');
  }

  return (
    <div className="station-container py-10">
      <div className="border-b-2 border-[#111111] pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#777777]">
          Skill-Based Boarding &amp; Team Matching
        </p>
        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-[32px] font-bold uppercase tracking-tight text-[#111111] sm:text-[40px]">
            Find Your Crew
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
            className={`border-2 border-[#111111] px-3.5 py-2 font-display text-[12px] font-bold uppercase tracking-wide cursor-pointer ${
              tab === t.id ? 'bg-[#111111] text-[#FFD600]' : 'bg-white text-[#111111] hover:bg-[#FFD600]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!currentUser && tab !== 'crews' && tab !== 'builders' && (
        <div className="mt-6 border-2 border-[#111111] bg-[#FFD600] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-[15px] font-bold uppercase text-[#111111]">
              Issue your Travel Pass to unlock Crew Matching
            </p>
            <p className="text-[13px] text-[#111111]">
              Sign in or create your profile with skills, interests, and availability so our algorithm finds complementary teammates.
            </p>
          </div>
          <button type="button" onClick={onOpenAuth} className="rail-btn-dark px-5 py-2.5 text-[12px] uppercase cursor-pointer">
            Sign In / Create Pass
          </button>
        </div>
      )}

      {/* Search & Filters for match/crews/builders */}
      {(tab === 'crews' || tab === 'builders') && (
        <div className="mt-6 grid grid-cols-1 gap-2 border-2 border-[#111111] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, tech, themes, crew…"
              className="h-9 w-full border border-[#111111] pl-9 pr-3 text-[13px]"
            />
          </div>
          {tab === 'builders' && (
            <>
              <select
                value={expFilter}
                onChange={(e) => setExpFilter(e.target.value as 'all' | ExperienceLevel)}
                className="h-9 border border-[#111111] px-2 text-[12px]"
                aria-label="Filter experience"
              >
                <option value="all">All experience</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Veteran">Veteran</option>
              </select>
              <input
                value={collegeFilter}
                onChange={(e) => setCollegeFilter(e.target.value)}
                placeholder="College…"
                className="h-9 border border-[#111111] px-2.5 text-[12px]"
              />
              <div className="flex gap-2">
                <input
                  value={locFilter}
                  onChange={(e) => setLocFilter(e.target.value)}
                  placeholder="City…"
                  className="h-9 flex-1 border border-[#111111] px-2.5 text-[12px]"
                />
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={minHours || ''}
                  onChange={(e) => setMinHours(Number(e.target.value) || 0)}
                  placeholder="Hrs+"
                  className="h-9 w-16 border border-[#111111] px-2 text-[12px]"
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
            <div className="border-2 border-[#111111] bg-white p-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-[#111111]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-[18px] font-bold uppercase">
                No complementary builders registered yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-[#555555]">
                HackStation never shows fake participant profiles. Once real builders issue Travel Passes with their skills, complementary matches appear right here (rewarding missing skills, shared themes, and compatible hours).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((m) => (
                <article key={m.pass.id} className="border-2 border-[#111111] bg-white p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[17px] font-bold text-[#111111]">{m.pass.name}</h3>
                      <p className="text-[12px] text-[#666666]">
                        {m.pass.college || 'Independent'} {m.pass.location ? `· ${m.pass.location}` : ''}
                      </p>
                    </div>
                    <span className="border-2 border-[#111111] bg-[#FFD600] px-2 py-1 font-display text-[13px] font-bold tabular-nums">
                      {m.score}% MATCH
                    </span>
                  </div>
                  <p className="mt-3 text-[12px] font-semibold text-[#1c7c4a]">
                    {m.reasons.join(' • ')}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {m.pass.skills.slice(0, 5).map((s) => (
                      <span key={s} className="border border-[#c8c0af] bg-[#F5F0E5] px-1.5 py-0.5 text-[10px] font-bold uppercase">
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
            <div className="border-2 border-[#111111] bg-white p-10 text-center">
              <p className="font-display text-[18px] font-bold uppercase">No crews boarding yet</p>
              <p className="mt-1 text-[13px] text-[#555555]">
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
                  <article key={crew.id} className="flex flex-col border-2 border-[#111111] bg-white">
                    <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#111111] px-4 py-2.5 text-white">
                      <span className="font-display text-[13px] font-bold uppercase text-[#FFD600] truncate">
                        {crew.name}
                      </span>
                      <span className="shrink-0 bg-[#FFD600] px-1.5 py-0.5 text-[10px] font-bold text-[#111111] tabular-nums">
                        {crew.memberIds.length}/{crew.maxSize} SEATS
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      {crew.hackathonTitle && (
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                          Target: {crew.hackathonTitle}
                        </p>
                      )}
                      <p className="mt-1.5 text-[13px] text-[#333333]">{crew.description || 'Building together for the next departure.'}</p>

                      {/* Capacity bar */}
                      <div className="mt-4">
                        <div className="h-2 w-full border border-[#111111] bg-[#F5F0E5]">
                          <div
                            className="h-full bg-[#111111]"
                            style={{ width: `${Math.min(100, (crew.memberIds.length / crew.maxSize) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-[#666666] tabular-nums">
                          {Math.max(0, crew.maxSize - crew.memberIds.length)} open positions · {crew.visibility === 'public' ? 'Open Boarding' : 'Invite Only'}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {crew.requiredSkills.map((s) => (
                          <span key={s} className="border border-[#111111] bg-[#F5F0E5] px-1.5 py-0.5 text-[10px] font-bold uppercase">
                            Needs: {s}
                          </span>
                        ))}
                      </div>

                      {/* Members list for captain management */}
                      <div className="mt-4 border-t border-[#e5decb] pt-2.5 text-[12px]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">Boarded Crew</p>
                        <ul className="mt-1 space-y-1">
                          {crew.memberIds.map((mid) => {
                            const mp = profiles.find((p) => p.id === mid);
                            return (
                              <li key={mid} className="flex items-center justify-between gap-2">
                                <span className="truncate font-medium">
                                  {mp?.name || 'Builder'} {mid === crew.ownerId ? '(Captain)' : ''}
                                </span>
                                {isOwner && mid !== crew.ownerId && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveMember(crew.id, mid)}
                                    className="text-[#D94135] hover:underline cursor-pointer"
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

                      <div className="mt-auto flex gap-2 pt-4">
                        {isMember && !isOwner ? (
                          <button type="button" onClick={() => onLeaveCrew(crew.id)} className="rail-btn-ghost flex-1 py-2 text-[11px] uppercase inline-flex items-center justify-center gap-1 cursor-pointer">
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave Crew
                          </button>
                        ) : isOwner ? (
                          <span className="flex-1 border-2 border-[#111111] bg-[#eae3d3] py-2 text-center font-display text-[11px] font-bold uppercase">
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
            <div className="border-2 border-[#111111] bg-white p-10 text-center">
              <p className="font-display text-[16px] font-bold uppercase">No builders match</p>
              <p className="mt-1 text-[13px] text-[#666666]">Real Travel Passes appear here as participants join HackStation.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredBuilders.map((p) => (
                <article key={p.id} className="border-2 border-[#111111] bg-white p-4">
                  <h3 className="font-display text-[16px] font-bold">{p.name}</h3>
                  <p className="text-[12px] text-[#666666]">{p.college || p.location || p.experienceLevel}</p>
                  <p className="mt-2 line-clamp-2 text-[12px] text-[#333333]">{p.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.skills.slice(0, 4).map((s) => (
                      <span key={s} className="border border-[#c8c0af] bg-[#F5F0E5] px-1.5 py-0.5 text-[10px] font-bold uppercase">{s}</span>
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
        <form onSubmit={handleCreateSubmit} className="mt-6 max-w-2xl border-2 border-[#111111] bg-white p-6 space-y-4">
          <h2 className="font-display text-[20px] font-bold uppercase border-b-2 border-[#111111] pb-2">
            Commission a New Crew
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-name" className="mb-1 block text-[11px] font-bold uppercase">Crew name *</label>
              <input id="cr-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Night Express AI" className="h-10 w-full border-2 border-[#111111] px-3 text-[13px]" />
            </div>
            <div>
              <label htmlFor="cr-size" className="mb-1 block text-[11px] font-bold uppercase">Team size (2–10)</label>
              <input id="cr-size" type="number" min={2} max={10} value={maxSize} onChange={(e) => setMaxSize(Number(e.target.value))} className="h-10 w-full border-2 border-[#111111] px-3 text-[13px]" />
            </div>
          </div>
          <div>
            <label htmlFor="cr-desc" className="mb-1 block text-[11px] font-bold uppercase">Description</label>
            <textarea id="cr-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you building and who do you need?" className="w-full border-2 border-[#111111] p-3 text-[13px]" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-hack" className="mb-1 block text-[11px] font-bold uppercase">Target Hackathon</label>
              <select id="cr-hack" value={hackathonId} onChange={(e) => setHackathonId(e.target.value)} className="h-10 w-full border-2 border-[#111111] bg-white px-2 text-[13px]">
                <option value="">Open / Any hackathon</option>
                {hackathons.slice(0, 40).map((h) => (
                  <option key={h.id} value={h.id}>{h.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cr-vis" className="mb-1 block text-[11px] font-bold uppercase">Visibility</label>
              <select id="cr-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'invite_only')} className="h-10 w-full border-2 border-[#111111] bg-white px-2 text-[13px]">
                <option value="public">Public (accepting join requests)</option>
                <option value="invite_only">Invite only</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cr-skills" className="mb-1 block text-[11px] font-bold uppercase">Required skills (comma-separated)</label>
              <input id="cr-skills" value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="Backend, UI/UX, ML" className="h-10 w-full border-2 border-[#111111] px-3 text-[13px]" />
            </div>
            <div>
              <label htmlFor="cr-logo" className="mb-1 block text-[11px] font-bold uppercase">Crew logo URL (optional)</label>
              <input id="cr-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." className="h-10 w-full border-2 border-[#111111] px-3 text-[13px]" />
            </div>
          </div>
          {formError && <p className="text-[12px] font-bold text-[#D94135]">{formError}</p>}
          <button type="submit" className="rail-btn-primary h-11 px-6 text-[13px] uppercase tracking-wider cursor-pointer">
            Launch Crew
          </button>
        </form>
      )}

      {/* TAB: REQUESTS & INVITES */}
      {tab === 'requests' && (
        <div className="mt-6 space-y-3">
          {myRequests.length === 0 ? (
            <div className="border-2 border-[#111111] bg-white p-10 text-center text-[13px] text-[#666666]">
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
                <div key={req.id} className="flex flex-col gap-3 border-2 border-[#111111] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="bg-[#FFD600] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#111111]">
                      {req.kind} · {req.status}
                    </span>
                    <p className="mt-1 font-display text-[15px] font-bold text-[#111111]">
                      {crew?.name || 'Crew'} — {sender?.name || 'Builder'}
                    </p>
                    {req.message && <p className="text-[12px] text-[#555555]">{req.message}</p>}
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      {isIncoming ? (
                        <>
                          <button type="button" onClick={() => onRespondRequest(req.id, 'accepted')} className="inline-flex h-9 items-center gap-1 border-2 border-[#111111] bg-[#1c7c4a] px-3 text-[11px] font-bold uppercase text-white cursor-pointer">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept
                          </button>
                          <button type="button" onClick={() => onRespondRequest(req.id, 'declined')} className="inline-flex h-9 items-center gap-1 border-2 border-[#111111] bg-[#D94135] px-3 text-[11px] font-bold uppercase text-white cursor-pointer">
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
          <div className="w-full max-w-sm border-2 border-[#111111] bg-white p-5">
            <h3 className="font-display text-[16px] font-bold uppercase">Invite to Crew</h3>
            <select
              value={selectedCrewForInvite}
              onChange={(e) => setSelectedCrewForInvite(e.target.value)}
              className="mt-3 h-10 w-full border-2 border-[#111111] px-2 text-[13px]"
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
