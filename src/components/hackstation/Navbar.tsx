import { useState } from 'react';
import {
  Bell,
  Mail,
  Menu,
  Plus,
  TrainFront,
  User,
  X,
} from 'lucide-react';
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
  { id: 'crew', label: 'Find Your Crew' },
  { id: 'community', label: 'Community' },
  { id: 'tickets', label: 'My Tickets' },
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
    <header className="sticky top-0 z-40 border-b-2 border-[#111111] bg-[#111111] text-white">
      <div className="station-container flex h-16 items-center justify-between gap-3">
        {/* Brand signage */}
        <button
          type="button"
          onClick={() => go('station')}
          className="flex shrink-0 items-center gap-2.5 text-left cursor-pointer"
          aria-label="HackStation home"
        >
          <span className="flex h-9 w-9 items-center justify-center border-2 border-[#FFD600] bg-[#FFD600] text-[#111111]">
            <TrainFront className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[17px] font-bold tracking-tight text-white">
              HACKSTATION
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FFD600]">
              Central Terminal
            </span>
          </span>
        </button>

        {/* Primary desktop navigation */}
        <nav
          className="hidden items-center gap-0.5 xl:flex"
          aria-label="Primary navigation"
        >
          {PRIMARY_LINKS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`font-display px-3 py-2 text-[13px] font-semibold uppercase tracking-wide whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#FFD600] text-[#111111]'
                    : 'text-[#F5F0E5] hover:bg-[#222222] hover:text-[#FFD600]'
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
            onClick={() => go('inbox')}
            className={`relative flex h-9 w-9 items-center justify-center border border-[#333333] transition-colors cursor-pointer ${
              activeView === 'inbox'
                ? 'border-[#FFD600] bg-[#FFD600] text-[#111111]'
                : 'text-[#F5F0E5] hover:border-[#FFD600] hover:text-[#FFD600]'
            }`}
            aria-label="Inbox"
            title="Inbox"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {unreadMessages > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center bg-[#D94135] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadMessages}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative flex h-9 w-9 items-center justify-center border border-[#333333] text-[#F5F0E5] transition-colors hover:border-[#FFD600] hover:text-[#FFD600] cursor-pointer"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center bg-[#D94135] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => (currentUser ? go('profile') : onOpenAuth())}
            className={`hidden h-9 items-center gap-1.5 border px-2.5 text-[12px] font-semibold sm:inline-flex cursor-pointer whitespace-nowrap ${
              activeView === 'profile'
                ? 'border-[#FFD600] bg-[#FFD600] text-[#111111]'
                : 'border-[#333333] text-[#F5F0E5] hover:border-[#FFD600] hover:text-[#FFD600]'
            }`}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSubmit}
            className="hidden h-9 items-center gap-1 border-2 border-[#FFD600] bg-[#FFD600] px-3 font-display text-[12px] font-bold uppercase tracking-wide text-[#111111] hover:bg-[#ecc600] sm:inline-flex cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Submit Event</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center border border-[#333333] text-[#F5F0E5] xl:hidden cursor-pointer"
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

      {/* Tablet / Mobile Drawer Nav */}
      {mobileOpen && (
        <nav
          className="border-t border-[#2d2d2d] bg-[#161616] px-4 py-3 xl:hidden"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRIMARY_LINKS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`font-display px-3 py-2.5 text-left text-[13px] font-semibold uppercase tracking-wide cursor-pointer ${
                    active
                      ? 'bg-[#FFD600] text-[#111111]'
                      : 'border border-[#2e2e2e] text-[#F5F0E5] hover:border-[#FFD600]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#2d2d2d] pt-3 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (currentUser) go('profile');
                else onOpenAuth();
              }}
              className="flex-1 border border-[#444444] px-3 py-2 text-[12px] font-semibold text-[#F5F0E5] cursor-pointer"
            >
              {currentUser ? `Travel Pass: ${currentUser.name}` : 'Sign In / Join'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSubmit();
              }}
              className="flex-1 bg-[#FFD600] px-3 py-2 font-display text-[12px] font-bold uppercase text-[#111111] cursor-pointer"
            >
              + Submit Event
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
