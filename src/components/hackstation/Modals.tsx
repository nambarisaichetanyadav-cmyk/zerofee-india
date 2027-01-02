import { useState } from 'react';
import { Bell, ShieldCheck, X } from 'lucide-react';
import { SignIn, SignUp } from '@clerk/react';
import {
  STUDENT_BRANCHES,
  STUDENT_YEARS,
  canHaveBio,
  isClerkConfigured,
} from '../../lib/authConfig';
import type {
  DestinationKind,
  EventSubmission,
  NotificationItem,
  ParticipationMode,
  StationView,
} from '../../types/hackstation';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitAuth: (
    mode: 'signin' | 'signup',
    email: string,
    password: string,
    name: string,
    meta?: { branch: string; year: string }
  ) => Promise<string | null>;
}

export function AuthModal({ open, onClose, onSubmitAuth }: AuthModalProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [branch, setBranch] = useState<string>('CSE');
  const [year, setYear] = useState<string>('1st Year');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@') || password.length < 6) {
      setError('Enter a valid email and password (6+ characters).');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Enter your name for your Travel Pass.');
      return;
    }
    setBusy(true);
    setError(null);
    const errMsg = await onSubmitAuth(
      mode,
      cleanedEmail,
      password,
      name.trim(),
      mode === 'signup' ? { branch, year } : undefined
    );
    setBusy(false);
    if (errMsg) setError(errMsg);
    else onClose();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[#2f2f2f] bg-[#0a0a0a] text-white">
        <div className="flex items-center justify-between border-b-2 border-[#FFD400] bg-[#1c1c1c] px-5 py-4">
          <div>
            <p className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#FFD400]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Open to All Students
            </p>
            <h2 className="mt-0.5 font-display text-[20px] font-bold uppercase text-white">
              {mode === 'signup' ? 'Create Your Travel Pass' : 'Sign In to HackStation'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-white hover:text-[#FFD400] cursor-pointer" aria-label="Close auth modal">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {isClerkConfigured ? (
          <div className="max-h-[82dvh] overflow-y-auto p-4 thin-scroll">
            <p className="mb-3 rounded-lg border border-[#FFD400]/40 bg-[#FFD400]/10 px-3 py-2 text-[11px] font-semibold text-[#FFD400]">
              Sign in securely with <strong>Google</strong> or any email via Clerk.
            </p>
            <div className="flex justify-center">
              {mode === 'signup' ? (
                <SignUp
                  routing="hash"
                  forceRedirectUrl={typeof window !== 'undefined' ? window.location.origin : '/'}
                  fallbackRedirectUrl={typeof window !== 'undefined' ? window.location.origin : '/'}
                />
              ) : (
                <SignIn
                  routing="hash"
                  forceRedirectUrl={typeof window !== 'undefined' ? window.location.origin : '/'}
                  fallbackRedirectUrl={typeof window !== 'undefined' ? window.location.origin : '/'}
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
              className="mt-3 w-full text-center text-[12px] font-semibold text-[#FFD400] underline cursor-pointer"
            >
              {mode === 'signup' ? 'Already have a pass? Sign in' : 'New student? Create your pass'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-[13px]">
            <p className="rounded-lg border border-[#2f2f2f] bg-[#FFD400] px-3 py-2 text-[11px] font-semibold text-[#0a0a0a]">
              Add <code className="font-mono-num">VITE_CLERK_PUBLISHABLE_KEY</code> on Vercel for live Google Sign-In via Clerk.
            </p>
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-10 w-full rounded-lg border border-[#333333] bg-[#141414] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase">Branch</label>
                    <select value={branch} onChange={(e) => setBranch(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#141414] px-2 text-white">
                      {STUDENT_BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase">Year</label>
                    <select value={year} onChange={(e) => setYear(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#141414] px-2 text-white">
                      {STUDENT_YEARS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-[#a3a3a3]">
                  {canHaveBio(year) ? 'Public bio unlocked (3rd Year+).' : 'No bio needed yet — unlocks from 3rd Year.'}
                </p>
              </>
            )}
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com or college email"
                className="h-10 w-full rounded-lg border border-[#333333] bg-[#141414] px-3 text-white focus:border-[#FFD400] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#141414] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
            </div>
            {error && <p className="text-[12px] font-bold text-[#FFD400]">{error}</p>}
            <button type="submit" disabled={busy} className="rail-btn-primary h-11 w-full text-[13px] uppercase cursor-pointer">
              {busy ? 'Processing…' : mode === 'signup' ? 'Create Travel Pass' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => { setError(null); setMode(mode === 'signup' ? 'signin' : 'signup'); }}
              className="w-full pt-1 text-center text-[12px] font-semibold text-[#d4d4d4] underline hover:text-[#FFD400] cursor-pointer"
            >
              {mode === 'signup' ? 'Already have a pass? Sign in' : 'New student? Create a free Travel Pass'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface SubmitEventModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitEvent: (sub: Omit<EventSubmission, 'id' | 'submittedBy' | 'status' | 'createdAt'>) => void;
}

export function SubmitEventModal({ open, onClose, onSubmitEvent }: SubmitEventModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [kind, setKind] = useState<DestinationKind>('hackathon');
  const [mode, setMode] = useState<ParticipationMode>('online');
  const [location, setLocation] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [deadline, setDeadline] = useState('');
  const [prizePool, setPrizePool] = useState('');
  const [freeConfirmed, setFreeConfirmed] = useState(false);
  const [eligibility, setEligibility] = useState('Open to Students');
  const [teamSize, setTeamSize] = useState('1–4 members');
  const [technologies, setTechnologies] = useState('');
  const [rules, setRules] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !organizer.trim() || !description.trim()) {
      setError('Title, organizer, and description are required.');
      return;
    }
    if (!/^https:\/\//i.test(registrationUrl.trim())) {
      setError('Registration URL must start with https://');
      return;
    }
    if (!freeConfirmed) {
      setError('You must confirm this event has a ₹0 (completely free) entry fee.');
      return;
    }
    if (deadline) {
      const endMs = new Date(`${deadline}T23:59:59+05:30`).getTime();
      if (!Number.isNaN(endMs) && endMs < Date.now()) {
        setError('Deadline has already passed. Expired events are automatically removed.');
        return;
      }
    }
    setError(null);
    onSubmitEvent({
      title: title.trim(),
      description: description.trim(),
      bannerUrl: bannerUrl.trim(),
      organizer: organizer.trim(),
      kind,
      mode,
      location: location.trim() || (mode === 'online' ? 'Online' : 'India'),
      registrationUrl: registrationUrl.trim(),
      eventStart,
      eventEnd,
      deadline,
      prizePool: prizePool.trim(),
      entryFee: 'Free (₹0)',
      eligibility: eligibility.trim() || 'Open to Students',
      teamSize: teamSize.trim() || '1–4 members',
      technologies: technologies.split(',').map((s) => s.trim()).filter(Boolean),
      rules: rules.trim(),
    });
    setTitle('');
    setDescription('');
    setRegistrationUrl('');
    setFreeConfirmed(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6" role="dialog" aria-modal="true">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col border-2 border-[#2f2f2f] bg-[#0a0a0a] text-white">
        <div className="flex items-center justify-between border-b-2 border-[#FFD400] bg-[#1c1c1c] px-5 py-4 text-white">
          <h2 className="font-display text-[18px] font-bold uppercase text-[#FFD400]">
            Submit Hackathon / Event
          </h2>
          <button type="button" onClick={onClose} className="text-white hover:text-[#FFD400] cursor-pointer" aria-label="Close submit modal">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3.5 text-[13px] thin-scroll">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Title *</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Organizer *</label>
              <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Type</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as DestinationKind)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2 text-white">
                <option value="hackathon">Hackathon</option>
                <option value="workshop">Workshop</option>
                <option value="conference">Conference</option>
                <option value="meetup">Meetup</option>
                <option value="webinar">Webinar</option>
                <option value="competition">Coding Competition</option>
                <option value="talk">Tech Talk</option>
                <option value="startup">Startup Event</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as ParticipationMode)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2 text-white">
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Location</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru / Online" className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Registration URL *</label>
              <input type="url" value={registrationUrl} onChange={(e) => setRegistrationUrl(e.target.value)} placeholder="https://..." className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Event Start</label>
              <input type="date" value={eventStart} onChange={(e) => setEventStart(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Event End</label>
              <input type="date" value={eventEnd} onChange={(e) => setEventEnd(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Registration Deadline</label>
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Prize Pool</label>
              <input value={prizePool} onChange={(e) => setPrizePool(e.target.value)} placeholder="₹1,00,000" className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Entry Fee (Locked)</label>
              <input value="₹0 · Free Entry Only" readOnly className="h-9 w-full border-2 border-[#2f2f2f] bg-[#1a1a1a] px-2.5 font-semibold text-[#FFD400]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Team Size</label>
              <input value={teamSize} onChange={(e) => setTeamSize(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Eligibility</label>
              <input value={eligibility} onChange={(e) => setEligibility(e.target.value)} className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase">Banner URL (optional)</label>
              <input value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} placeholder="https://..." className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Technologies (comma-separated)</label>
            <input value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="React, AI/ML, Solidity" className="h-9 w-full border-2 border-[#2f2f2f] bg-[#141414] px-2.5 text-white" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Description *</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border-2 border-[#2f2f2f] bg-[#141414] p-2.5 text-white" />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase">Rules (one per line)</label>
            <textarea rows={2} value={rules} onChange={(e) => setRules(e.target.value)} className="w-full border-2 border-[#2f2f2f] bg-[#141414] p-2.5 text-white" />
          </div>
          <label className="flex cursor-pointer items-start gap-2 border-2 border-[#2f2f2f] bg-[#141414] p-2.5 text-[12px] font-semibold">
            <input
              type="checkbox"
              checked={freeConfirmed}
              onChange={(e) => setFreeConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#FFD400]"
            />
            <span>
              I confirm this opportunity has a <strong>₹0 entry fee</strong> (completely free to apply/participate) and will be auto-deleted once its deadline passes.
            </span>
          </label>
          {error && <p className="text-[12px] font-bold text-[#FFD400]">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rail-btn-ghost px-4 py-2 text-[12px] uppercase cursor-pointer">Cancel</button>
            <button type="submit" className="rail-btn-primary px-5 py-2 text-[12px] uppercase cursor-pointer">Submit for Boarding</button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface NotificationsDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onNavigate: (view: StationView) => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onNavigate,
}: NotificationsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l-2 border-[#2f2f2f] bg-[#0a0a0a]">
        <div className="flex items-center justify-between border-b-2 border-[#FFD400] bg-[#1c1c1c] px-4 py-3.5 text-white">
          <span className="inline-flex items-center gap-2 font-display text-[14px] font-bold uppercase text-[#FFD400]">
            <Bell className="h-4 w-4" aria-hidden="true" /> Announcements
          </span>
          <div className="flex items-center gap-3">
            <button type="button" onClick={onMarkAllRead} className="text-[11px] font-semibold text-[#FFD400] underline cursor-pointer">
              Mark all read
            </button>
            <button type="button" onClick={onClose} aria-label="Close notifications" className="cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 thin-scroll">
          {notifications.length === 0 ? (
            <p className="p-4 text-[13px] text-[#a3a3a3]">No station announcements yet.</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onNavigate(n.linkView);
                  onClose();
                }}
                className={`block w-full border-2 border-[#2f2f2f] p-3 text-left cursor-pointer ${n.read ? 'bg-[#141414]' : 'bg-[#FFD400] text-[#0a0a0a]'}`}
              >
                <p className="font-display text-[13px] font-bold">{n.title}</p>
                {n.body && <p className="mt-0.5 text-[12px] text-[#d4d4d4]">{n.body}</p>}
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
