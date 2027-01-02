import { useState } from 'react';
import { Briefcase, Code2, Globe, Lock, MessageSquare, UserPlus, X } from 'lucide-react';
import {
  STUDENT_BRANCHES,
  STUDENT_YEARS,
  TEAM_ROLES,
  canHaveBio,
  isSeniorYear,
  shortBranch,
} from '../../lib/authConfig';
import type { ExperienceLevel, LookingStatus, TravelPass } from '../../types/hackstation';

interface ProfileEditorProps {
  profile: TravelPass;
  onSave: (updated: TravelPass) => void;
  onSignOut: () => void;
}

export function ProfileEditorView({ profile, onSave, onSignOut }: ProfileEditorProps) {
  const [name, setName] = useState(profile.name);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [college, setCollege] = useState(profile.college || '');
  const [branch, setBranch] = useState(profile.branch || 'CSE');
  const [year, setYear] = useState(profile.year || '1st Year');
  const [teamRole, setTeamRole] = useState(profile.teamRole || 'Beginner (Ready to Learn)');
  const [rollNumber, setRollNumber] = useState(profile.rollNumber || '');
  const [location, setLocation] = useState(profile.location || '');
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState(profile.skills.join(', '));
  const [exp, setExp] = useState<ExperienceLevel>(profile.experienceLevel);
  const [interests, setInterests] = useState(profile.interests.join(', '));
  const [preferredTech, setPreferredTech] = useState(profile.preferredTech.join(', '));
  const [preferredThemes, setPreferredThemes] = useState(profile.preferredThemes.join(', '));
  const [achievements, setAchievements] = useState(profile.achievements.join(', '));
  const [hours, setHours] = useState(profile.availableHours);
  const [github, setGithub] = useState(profile.githubUrl);
  const [linkedin, setLinkedin] = useState(profile.linkedinUrl);
  const [portfolio, setPortfolio] = useState(profile.portfolioUrl);
  const [status, setStatus] = useState<LookingStatus>(profile.lookingStatus);

  const bioAllowed = canHaveBio(year);

  function splitCsv(v: string) {
    return v.split(',').map((s) => s.trim()).filter(Boolean);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      ...profile,
      name: name.trim() || profile.name,
      avatarUrl: avatarUrl.trim(),
      college: college.trim(),
      branch,
      year,
      teamRole,
      rollNumber: rollNumber.trim().toUpperCase(),
      location: location.trim(),
      // Strictly enforce: 1st & 2nd years cannot save a public bio; unlocked from 3rd Year+
      bio: bioAllowed ? bio.trim() : '',
      skills: splitCsv(skills),
      experienceLevel: exp,
      interests: splitCsv(interests),
      preferredTech: splitCsv(preferredTech),
      preferredThemes: splitCsv(preferredThemes),
      achievements: splitCsv(achievements),
      availableHours: Math.max(1, Math.min(80, Number(hours) || 10)),
      githubUrl: github.trim(),
      linkedinUrl: linkedin.trim(),
      portfolioUrl: portfolio.trim(),
      lookingStatus: status,
    });
  }

  return (
    <div className="station-container py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#2f2f2f] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8a8a]">Student Credentials</p>
          <h1 className="font-display text-[32px] font-bold uppercase text-white">My Travel Pass</h1>
        </div>
        <button type="button" onClick={onSignOut} className="rail-btn-ghost px-4 py-2 text-[12px] uppercase cursor-pointer">
          Sign Out
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 max-w-3xl rounded-xl border-2 border-[#2f2f2f] bg-[#141414] p-6 space-y-4 text-white">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Photo URL</label>
            <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">College / University</label>
            <input value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. MVGR College, IIT, NIT…" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">City / Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Vizianagaram / Hyderabad / Bengaluru" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#FFD400]">Branch *</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="h-10 w-full rounded-lg border border-[#FFD400]/60 bg-[#0e0e0e] px-2 text-[13px]">
              {STUDENT_BRANCHES.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#FFD400]">Year *</label>
            <select value={year} onChange={(e) => setYear(e.target.value)} className="h-10 w-full rounded-lg border border-[#FFD400]/60 bg-[#0e0e0e] px-2 text-[13px]">
              {STUDENT_YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#FFD400]">Preferred Team Role</label>
            <select value={teamRole} onChange={(e) => setTeamRole(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-[13px]">
              {TEAM_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Roll Number (optional)</label>
            <input value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="Optional" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 font-mono-num text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Email</label>
            <input value={profile.email} disabled className="h-10 w-full rounded-lg border border-[#2a2a2a] bg-[#0a0a0a] px-3 font-mono-num text-[12px] text-[#8a8a8a]" />
          </div>
        </div>

        {/* Bio strictly unlocked starting from 3rd Year */}
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase">
            {bioAllowed ? (
              <span>Biography</span>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 text-[#FFD400]" aria-hidden="true" />
                <span className="text-[#a3a3a3]">Biography (Unlocks in 3rd Year)</span>
              </>
            )}
          </label>
          {bioAllowed ? (
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share what you've built, competitions you've joined, and how you mentor juniors…"
              className="w-full rounded-lg border border-[#333333] bg-[#0e0e0e] p-3 text-[13px] focus:border-[#FFD400] focus:outline-none"
            />
          ) : (
            <div className="rounded-lg border border-dashed border-[#3a3a3a] bg-[#0e0e0e] px-4 py-3 text-[12px] text-[#a3a3a3]">
              <strong className="text-[#FFD400]">1st &amp; 2nd Year policy:</strong> Bios are locked until <strong className="text-white">3rd Year</strong> so you can focus purely on picking your <strong className="text-white">Preferred Team Role</strong>, <strong className="text-white">Skills</strong>, and <strong className="text-white">Interests</strong>.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Experience Level</label>
            <select value={exp} onChange={(e) => setExp(e.target.value as ExperienceLevel)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-[13px]">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="Veteran">Veteran</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Available Hours / Week</label>
            <input type="number" min={1} max={80} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Boarding Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as LookingStatus)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-[13px]">
              <option value="looking_for_team">Looking for a team</option>
              <option value="looking_for_teammates">Looking for teammates</option>
              <option value="not_looking">Not looking right now</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Skills (comma-separated)</label>
            <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Python, Figma, Pitching" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Preferred Technologies</label>
            <input value={preferredTech} onChange={(e) => setPreferredTech(e.target.value)} placeholder="Next.js, PyTorch, Arduino" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Interests</label>
            <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="Open Source, Startups, AI" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Preferred Hackathon Themes</label>
            <input value={preferredThemes} onChange={(e) => setPreferredThemes(e.target.value)} placeholder="AI/ML, FinTech, HealthTech" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase">Achievements (optional)</label>
          <input value={achievements} onChange={(e) => setAchievements(e.target.value)} placeholder="SIH Finalist, Club Lead, First Hackathon!" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">GitHub URL</label>
            <input value={github} onChange={(e) => setGithub(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">LinkedIn URL</label>
            <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Portfolio URL</label>
            <input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-[13px]" />
          </div>
        </div>

        <button type="submit" className="rail-btn-primary h-11 px-6 text-[13px] uppercase tracking-wider cursor-pointer">
          Save Travel Pass
        </button>
      </form>
    </div>
  );
}

interface PublicProfileModalProps {
  profile: TravelPass | null;
  canMsg: boolean;
  isSelf: boolean;
  onClose: () => void;
  onConnect: (userId: string) => void;
  onMessage: (userId: string) => void;
}

export function PublicProfileModal({
  profile: p,
  canMsg,
  isSelf,
  onClose,
  onConnect,
  onMessage,
}: PublicProfileModalProps) {
  if (!p) return null;
  const showBio = canHaveBio(p.year) && Boolean(p.bio);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-xl overflow-hidden rounded-xl border-2 border-[#2f2f2f] bg-[#0a0a0a] text-white">
        <div className="flex items-start justify-between border-b-2 border-[#FFD400] bg-[#1c1c1c] px-5 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0a0a0a]">
                TRAVEL PASS · {p.experienceLevel}
              </span>
              {p.branch && (
                <span className="border border-[#FFD400] bg-[#0a0a0a] px-1.5 py-0.5 font-mono-num text-[10px] font-bold uppercase text-[#FFD400]">
                  {shortBranch(p.branch)}{p.year ? ` · ${p.year}` : ''}
                </span>
              )}
              {isSeniorYear(p.year) && (
                <span className="bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0a0a0a]">
                  Senior Mentor
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-[22px] font-bold">{p.name}</h2>
            <p className="text-[12px] text-[#cccccc]">
              {p.college || 'Student Builder'} {p.location ? `· ${p.location}` : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-white hover:text-[#FFD400] cursor-pointer" aria-label="Close profile">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {p.teamRole && (
            <p className="inline-block rounded border border-[#FFD400]/50 bg-[#FFD400]/10 px-2.5 py-1 text-[11px] font-bold uppercase text-[#FFD400]">
              Role: {p.teamRole}
            </p>
          )}
          {showBio && <p className="text-[13px] text-[#d4d4d4]">{p.bio}</p>}
          <div className="flex flex-wrap gap-1.5">
            {p.skills.map((s) => (
              <span key={s} className="border border-[#2f2f2f] bg-[#141414] px-2 py-0.5 text-[11px] font-bold uppercase">{s}</span>
            ))}
          </div>
          <p className="text-[12px] text-[#a3a3a3]">
            Availability: <strong>{p.availableHours}h/week</strong> · Status: <strong className="uppercase">{p.lookingStatus.replace(/_/g, ' ')}</strong>
          </p>
          <div className="flex flex-wrap gap-3 text-[12px] font-bold">
            {p.githubUrl && <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><Code2 className="h-3.5 w-3.5" aria-hidden="true" />GitHub</a>}
            {p.linkedinUrl && <a href={p.linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><Briefcase className="h-3.5 w-3.5" aria-hidden="true" />LinkedIn</a>}
            {p.portfolioUrl && <a href={p.portfolioUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><Globe className="h-3.5 w-3.5" aria-hidden="true" />Portfolio</a>}
          </div>

          {!isSelf && (
            <div className="flex flex-wrap gap-2 border-t-2 border-[#2f2f2f] pt-4">
              <button type="button" onClick={() => onConnect(p.id)} className="rail-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 text-[12px] uppercase cursor-pointer">
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Connect
              </button>
              <button
                type="button"
                disabled={!canMsg}
                onClick={() => {
                  onClose();
                  onMessage(p.id);
                }}
                className="rail-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[12px] uppercase disabled:opacity-45 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {canMsg ? 'Send Message' : 'Connect to Message'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
