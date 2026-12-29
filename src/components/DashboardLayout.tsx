import { useState, type ReactNode } from 'react';
import {
  CarFront,
  Compass,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import type { DashboardSection, UserProfile } from '../types/commute';
import { getInitials, getUserRoleLabel } from '../utils/formatters';
import { RouteMateLogo } from './RouteMateLogo';

interface DashboardLayoutProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  profile: UserProfile;
  pendingIncomingCount: number;
  onOpenCreateRide: () => void;
  onSignOut: () => void;
  signingOut: boolean;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: DashboardSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'find-rides', label: 'Find rides', icon: Compass },
  { id: 'my-rides', label: 'My rides', icon: CarFront },
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
];

const SECTION_META: Record<
  DashboardSection,
  { title: string; subtitle: string }
> = {
  overview: {
    title: 'Overview',
    subtitle: 'Your live campus commute snapshot and upcoming rides.',
  },
  'find-rides': {
    title: 'Find rides',
    subtitle: 'Search active student carpools by pickup and destination.',
  },
  'my-rides': {
    title: 'My rides',
    subtitle: 'Manage routes you have published to the RouteMate network.',
  },
  requests: {
    title: 'Requests',
    subtitle: 'Review incoming seat requests and track rides you requested.',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Manage your student details, role, and campus verification.',
  },
};

export function DashboardLayout({
  activeSection,
  onSelectSection,
  profile,
  pendingIncomingCount,
  onOpenCreateRide,
  onSignOut,
  signingOut,
  children,
}: DashboardLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const currentMeta = SECTION_META[activeSection];

  const handleNavigate = (section: DashboardSection) => {
    onSelectSection(section);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = (showClose = false) => (
    <div className="flex h-full flex-col justify-between bg-navy-900 text-white">
      <div>
        <div className="flex h-16 items-center justify-between px-6 border-b border-white/10">
          <RouteMateLogo variant="light" size="sm" />
          {showClose && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav
          aria-label="Primary navigation"
          className="mt-5 px-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const showCount = item.id === 'requests' && pendingIncomingCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[42px] flex items-center justify-between rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 ${
                  isActive
                    ? 'bg-teal-600/20 text-teal-200 ring-1 ring-inset ring-teal-400/30'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      isActive ? 'text-teal-300' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {showCount && (
                  <span
                    className="font-mono text-xs font-semibold text-teal-200 tabular-nums"
                    aria-label={`${pendingIncomingCount} pending incoming requests`}
                  >
                    {pendingIncomingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        <button
          type="button"
          onClick={() => handleNavigate('profile')}
          className="w-full flex items-center gap-3 rounded-lg p-2 text-left hover:bg-white/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
        >
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500/20 text-xs font-bold text-teal-200 ring-1 ring-teal-400/30"
            aria-hidden="true"
          >
            {getInitials(profile.fullname)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {profile.fullname}
            </p>
            <p className="truncate text-xs text-slate-400 flex items-center gap-1">
              {profile.verified && (
                <ShieldCheck
                  className="h-3.5 w-3.5 text-teal-400 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{getUserRoleLabel(profile.userType)}</span>
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-[13px] font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-[256px] lg:shrink-0 sticky top-0 h-dvh">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile navigation drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-navy-950/55 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[82vw] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-400">RouteMate</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-display text-base sm:text-lg font-bold tracking-[-0.02em] text-navy-900">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCreateRide}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 active:bg-teal-800 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Post a ride</span>
          </button>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 max-w-[1280px] w-full mx-auto">
          <p className="mb-6 text-[14px] text-slate-600">
            {currentMeta.subtitle}
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
