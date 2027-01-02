import { useState } from 'react';
import { Bell, Bookmark, CalendarCheck, Mail, Menu, Plus, User, X } from 'lucide-react';
import type { StationView, TravelPass } from '../../types/hackstation';

interface NavbarProps {
  activeView: StationView;
  onNavigate: (view: StationView) => void;
  currentUser: TravelPass | null;
  unreadNotifications: number;
  unreadMessages: number;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
  onOpenSubmit: () => void;
}

const PRIMARY_LINKS: { id: StationView; label: string }[] = [
  { id: 'station', label: 'Station' },
  { id: 'hackathons', label: 'Hackathons' },
  { id: 'events', label: 'Events' },
  { id: 'crew', label: 'Team Finder' },
  { id: 'community', label: 'Community' },
];

export function Navbar({
  activeView,
  onNavigate,
  currentUser,
  unreadNotifications,
  unreadMessages,
  onOpenNotifications,
  onOpenAuth,
  onOpenSubmit,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function go(view: StationView) {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <header className="sticky top-0 z-50 bg-[#0a0a0a] text-white shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
      <div className="station-container flex h-16 items-center justify-between gap-3">
        {/* Signature yellow-outlined station logo plaque */}
        <button
          type="button"
          onClick={() => go('station')}
          className="inline-flex shrink-0 items-center rounded-md border-2 border-[#FFD400] bg-[#0a0a0a] px-3 py-1.5 text-left transition-colors hover:bg-[#1a1a1a] cursor-pointer"
          aria-label="HackStation home"
        >
          <span className="font-display text-[21px] font-extrabold uppercase leading-none tracking-wide text-white">
            HACK
          </span>
          <span className="font-display text-[21px] font-extrabold uppercase leading-none tracking-wide text-[#FFD400]">
            STATION
          </span>
        </button>

        {/* Primary desktop navigation */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Primary navigation"
        >
          {PRIMARY_LINKS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`font-display rounded-md px-3 py-1.5 text-[15px] font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#FFD400] text-[#0a0a0a]'
                    : 'hs-link-underline text-[#d4d4d4] hover:text-white'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right utility actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => go('tickets')}
            className={`hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 font-display text-[14px] font-bold uppercase tracking-wider whitespace-nowrap xl:inline-flex cursor-pointer transition-colors ${
              activeView === 'tickets'
                ? 'bg-[#2a2820] text-[#FFD400]'
                : 'text-[#d8d4ca] hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved</span>
          </button>

          <button
            type="button"
            onClick={() => go('tickets')}
            className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 font-display text-[14px] font-bold uppercase tracking-wider text-[#d8d4ca] whitespace-nowrap hover:text-white xl:inline-flex cursor-pointer transition-colors"
          >
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>My Tickets</span>
          </button>

          <button
            type="button"
            onClick={onOpenSubmit}
            className="hs-btn-shine hidden h-9 items-center gap-1.5 rounded-lg border-2 border-[#181818] bg-[#FFD400] px-3.5 font-display text-[14px] font-extrabold uppercase tracking-wider text-[#181818] shadow-[2px_2px_0_#000000] transition-transform hover:-translate-y-0.5 hover:bg-[#f2c900] sm:inline-flex cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
            <span>Submit Event</span>
          </button>

          <button
            type="button"
            onClick={() => go('inbox')}
            className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
              activeView === 'inbox'
                ? 'bg-[#FFD400] text-[#181818]'
                : 'text-[#d8d4ca] hover:bg-[#2a2a2a] hover:text-white'
            }`}
            aria-label="Inbox"
            title="Inbox"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {unreadMessages > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C93B2B] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadMessages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#d8d4ca] transition-colors hover:bg-[#2a2a2a] hover:text-white cursor-pointer"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C93B2B] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => (currentUser ? go('profile') : onOpenAuth())}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold transition-transform hover:scale-105 cursor-pointer ${
              currentUser
                ? 'bg-[#c026d3] text-white'
                : 'border border-[#444444] text-[#e5e2d9] hover:border-[#FFD400] hover:text-[#FFD400]'
            }`}
            aria-label={currentUser ? `Profile: ${currentUser.name}` : 'Sign In'}
            title={currentUser ? currentUser.name : 'Sign In / Issue Travel Pass'}
          >
            {currentUser ? (
              currentUser.name.slice(0, 1).toUpperCase()
            ) : (
              <User className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3a3a3a] text-[#e5e2d9] lg:hidden cursor-pointer"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Signature yellow dashed railway trim */}
      <div className="rail-dash-trim" aria-hidden="true" />

      {/* Mobile / Tablet Drawer Nav */}
      {mobileOpen && (
        <nav
          className="border-b border-[#333333] bg-[#1e1e1e] px-4 py-3 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[...PRIMARY_LINKS, { id: 'tickets' as StationView, label: 'My Tickets' }].map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`font-display rounded-md px-3 py-2 text-left text-[15px] font-bold uppercase tracking-wider cursor-pointer ${
                    active
                      ? 'bg-[#FFD400] text-[#181818]'
                      : 'border border-[#333333] text-[#f5f0e5] hover:border-[#FFD400]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2 border-t border-[#333333] pt-3 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (currentUser) go('profile');
                else onOpenAuth();
              }}
              className="flex-1 rounded-md border border-[#444444] px-3 py-2 text-[12px] font-semibold text-[#f5f0e5] cursor-pointer"
            >
              {currentUser ? currentUser.name : 'Sign In / Join'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSubmit();
              }}
              className="flex-1 rounded-md bg-[#FFD400] px-3 py-2 font-display text-[14px] font-extrabold uppercase text-[#181818] cursor-pointer"
            >
              + Submit Event
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
