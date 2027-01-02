import { useState } from 'react';
import { ArrowRight, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { SignIn, SignUp } from '@clerk/react';
import {
  STUDENT_BRANCHES,
  STUDENT_YEARS,
  TEAM_ROLES,
  canHaveBio,
  isClerkConfigured,
} from '../../lib/authConfig';
import { ChooMascot } from './ChooMascot';

interface AuthGateProps {
  liveCount: number;
  onLocalSignIn: (data: {
    mode: 'signin' | 'signup';
    name: string;
    email: string;
    college: string;
    branch: string;
    year: string;
    roleTitle: string;
    password: string;
  }) => Promise<string | null>;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.17 3.57-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.29v-3.1H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.39l3.99-3.1z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l3.99 3.1C6.23 6.87 8.88 4.76 12 4.76z" />
    </svg>
  );
}

export function AuthGate({ liveCount, onLocalSignIn }: AuthGateProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState<string>('CSE');
  const [year, setYear] = useState<string>('1st Year');
  const [roleTitle, setRoleTitle] = useState<string>('Beginner (Ready to Learn)');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Enter your name to issue your Travel Pass.');
      return;
    }
    setBusy(true);
    setError(null);
    const err = await onLocalSignIn({
      mode,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      college: college.trim(),
      branch,
      year,
      roleTitle,
      password,
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-clip bg-[#0a0a0a] text-white">
      <div className="hs-grain" aria-hidden="true" />

      {/* Top minimal station bar */}
      <header className="relative z-10 border-b border-[#222222] bg-[#0a0a0a]">
        <div className="station-container flex h-16 items-center justify-between">
          <div className="inline-flex items-center rounded-md border-2 border-[#FFD400] px-3 py-1.5">
            <span className="font-display text-[21px] font-extrabold uppercase leading-none text-white">
              HACK
            </span>
            <span className="font-display text-[21px] font-extrabold uppercase leading-none text-[#FFD400]">
              STATION
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD400]/50 bg-[#141414] px-3 py-1 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#FFD400]">
            <span className="hs-signal-lamp h-2 w-2 rounded-full bg-[#FFD400]" aria-hidden="true" />
            {liveCount > 0 ? `${liveCount} Free ₹0 Live` : '100% Free · ₹0 Entry'}
          </span>
        </div>
        <div className="rail-dash-trim" aria-hidden="true" />
      </header>

      {/* Main split boarding gate */}
      <main className="station-container relative z-10 flex flex-1 items-center py-10 sm:py-14">
        <div className="grid w-full grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left editorial intro */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <ChooMascot size={62} mood="wave" className="hs-bob shrink-0" label="Choo welcoming you" />
              <div className="rounded-lg border border-[#333333] bg-[#141414] px-3 py-2 text-[12px] text-[#d4d4d4]">
                <strong className="text-[#FFD400]">All aboard!</strong> Open to students from every college &amp; branch.
              </div>
            </div>

            <h1 className="mt-5 font-display text-[44px] font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-[58px] lg:text-[64px]">
              SIGN IN TO BOARD{' '}
              <span className="text-[#FFD400]">FREE HACKATHONS.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#c4c4c4]">
              Discover <span className="hs-stamp-chip">₹0 Free</span> hackathons, <span className="hs-stamp-chip">Internships</span>, <span className="hs-stamp-chip">Quizzes</span> &amp; <span className="hs-stamp-chip">Contests</span> synced daily — plus a beginner-friendly Team Finder to build cross-branch crews.
            </p>

            <div className="mt-7 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { icon: ShieldCheck, title: '₹0 Free Only', body: 'Paid & expired listings auto-removed daily.' },
                { icon: Users, title: 'Beginner Teams', body: 'First-timer roles, guides & senior mentors.' },
                { icon: Sparkles, title: 'Nearby Finder', body: 'GPS + city search across 100+ Indian hubs.' },
              ].map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-xl border border-[#2a2a2a] bg-[#141414] p-3.5">
                  <Icon className="h-4 w-4 text-[#FFD400]" aria-hidden="true" />
                  <p className="mt-2 font-display text-[15px] font-bold uppercase text-white">{title}</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#a3a3a3]">{body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border-2 border-[#303030] bg-[#141414] shadow-2xl">
              <div className="hs-hazard-bar" aria-hidden="true" />
              <div className="border-b border-[#262626] px-5 py-4">
                <p className="font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD400]">
                  Student Boarding Pass · Required
                </p>
                <h2 className="mt-0.5 font-display text-[24px] font-extrabold uppercase text-white">
                  {mode === 'signup' ? 'Create Your Pass' : 'Welcome Back'}
                </h2>
              </div>

              {isClerkConfigured ? (
                <div className="p-4">
                  <p className="mb-3 text-[12px] text-[#a3a3a3]">
                    Sign in securely with <strong className="text-white">Google</strong> or email via Clerk.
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
                    {mode === 'signup' ? 'Already have a pass? Sign in' : 'New here? Create your pass'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3 p-5 text-[13px]">
                  <button
                    type="button"
                    onClick={() =>
                      setError('Enable live Google Sign-In by adding VITE_CLERK_PUBLISHABLE_KEY (free on clerk.com) to Vercel. Use email below for instant access right now!')
                    }
                    className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#3a3a3a] bg-white px-4 font-ui text-[13px] font-bold text-[#0a0a0a] transition-colors hover:bg-[#f0f0f0] cursor-pointer"
                  >
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-3 py-0.5 text-[10px] font-mono-num uppercase tracking-widest text-[#737373]">
                    <span className="h-px flex-1 bg-[#2a2a2a]" />
                    <span>or continue with email</span>
                    <span className="h-px flex-1 bg-[#2a2a2a]" />
                  </div>

                  {mode === 'signup' && (
                    <>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="gate-name" className="mb-1 block text-[10px] font-bold uppercase text-[#d4d4d4]">Full Name *</label>
                          <input id="gate-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
                        </div>
                        <div>
                          <label htmlFor="gate-college" className="mb-1 block text-[10px] font-bold uppercase text-[#d4d4d4]">College</label>
                          <input id="gate-college" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. MVGR College" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="gate-branch" className="mb-1 block text-[10px] font-bold uppercase text-[#FFD400]">Branch</label>
                          <select id="gate-branch" value={branch} onChange={(e) => setBranch(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-white">
                            {STUDENT_BRANCHES.map((b) => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="gate-year" className="mb-1 block text-[10px] font-bold uppercase text-[#FFD400]">Year</label>
                          <select id="gate-year" value={year} onChange={(e) => setYear(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-white">
                            {STUDENT_YEARS.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label htmlFor="gate-role" className="mb-1 block text-[10px] font-bold uppercase text-[#d4d4d4]">Your Role (beginners welcome!)</label>
                        <select id="gate-role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-2 text-white">
                          {TEAM_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>
                      <p className="rounded-lg border border-[#2a2a2a] bg-[#0e0e0e] px-3 py-2 text-[11px] text-[#a3a3a3]">
                        {canHaveBio(year) ? (
                          <><strong className="text-[#FFD400]">Bio unlocked:</strong> As a {year} student, you can add a public bio inside your profile.</>
                        ) : (
                          <><strong className="text-white">No bio needed yet:</strong> Public bios unlock starting from <strong className="text-[#FFD400]">3rd Year</strong> — pick your skills &amp; learning role instead.</>
                        )}
                      </p>
                    </>
                  )}

                  <div>
                    <label htmlFor="gate-email" className="mb-1 block text-[10px] font-bold uppercase text-[#d4d4d4]">Email *</label>
                    <input id="gate-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@gmail.com or college email" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="gate-pass" className="mb-1 block text-[10px] font-bold uppercase text-[#d4d4d4]">Password *</label>
                    <input id="gate-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6+ characters" className="h-10 w-full rounded-lg border border-[#333333] bg-[#0e0e0e] px-3 text-white focus:border-[#FFD400] focus:outline-none" />
                  </div>

                  {error && <p className="rounded-lg border border-[#FFD400]/40 bg-[#FFD400]/10 px-3 py-2 text-[11px] font-semibold text-[#FFD400]">{error}</p>}

                  <button type="submit" disabled={busy} className="rail-btn-primary h-11 w-full gap-2 text-[13px] uppercase tracking-wider cursor-pointer">
                    <span>{busy ? 'Boarding…' : mode === 'signup' ? 'Enter HackStation' : 'Sign In & Enter'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => { setError(null); setMode(mode === 'signup' ? 'signin' : 'signup'); }}
                    className="w-full pt-1 text-center text-[12px] font-semibold text-[#d4d4d4] underline hover:text-[#FFD400] cursor-pointer"
                  >
                    {mode === 'signup' ? 'Already have a pass? Sign in' : 'New student? Create a free pass'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <div className="rail-track-divider" aria-hidden="true" />
    </div>
  );
}
