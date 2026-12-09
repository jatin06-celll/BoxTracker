import {
  Activity,
  BarChart3,
  ChevronDown,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Menu,
  PenSquare,
  Search,
  Settings,
  Sparkles,
  User,
  X
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Button, Dropdown } from '../components/ui';
import { useAuth } from '../features/auth/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/compose', label: 'Compose', icon: PenSquare },
  { to: '/tracking', label: 'Tracked Emails', icon: Activity },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/accounts', label: 'Connected Accounts', icon: Link2 },
  { to: '/ai', label: 'AI Assistant', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top Header + Horizontal Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Primary Top Utility Row */}
          <div className="flex h-14 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md p-1.5 text-ink-secondary hover:bg-canvas hover:text-ink md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <NavLink to="/" className="flex items-center gap-2 shrink-0">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-white">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold tracking-tight text-ink">BoxTracker</span>
              </NavLink>

              <div className="relative ml-2 hidden w-64 lg:block">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search emails and recipients"
                  placeholder="Search tracked emails..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-md border border-border bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={() => navigate('/compose')}
                className="hidden sm:inline-flex"
              >
                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Compose
              </Button>

              <Button
                size="sm"
                variant="ghost"
                aria-label="Settings"
                onClick={() => navigate('/settings')}
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </Button>

              <Dropdown
                trigger={
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink hover:bg-canvas"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">
                      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </span>
                    <span className="hidden max-w-[120px] truncate sm:inline">
                      {user?.name || 'Account'}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  </button>
                }
                items={[
                  { label: 'Profile', icon: User, onClick: () => navigate('/profile') },
                  { label: 'Settings', icon: Settings, onClick: () => navigate('/settings') },
                  { divider: true },
                  { label: 'Sign out', icon: LogOut, danger: true, onClick: handleLogout }
                ]}
              />
            </div>
          </div>

          {/* Horizontal Top Task/Navigation Bar (Desktop & Tablet) */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center justify-center gap-1 overflow-x-auto border-t border-border-subtle py-1 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-border bg-surface">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-white">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold text-ink">BoxTracker</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="space-y-0.5 px-2.5 py-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-accent-soft text-accent'
                          : 'text-ink-secondary hover:bg-canvas hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-6xl">
          <Outlet context={{ searchQuery }} />
        </div>
      </main>
    </div>
  );
}
