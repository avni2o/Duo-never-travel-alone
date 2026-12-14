import { useState, type ReactNode } from 'react';
import {
  Bell,
  Calculator,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  PlusCircle,
  Route,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  X,
  Home,
} from 'lucide-react';
import { DuoLogo } from './DuoLogo.tsx';
import type { AppPage, NotificationItem, UserProfile } from '../types/duo.ts';

interface AppShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  user: UserProfile | null;
  unreadCount: number;
  notifications: NotificationItem[];
  onRefreshNotifications: () => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onLogout: () => Promise<void>;
  children: ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
  requiresAuth?: boolean;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard, requiresAuth: true },
  { id: 'explore', label: 'Explore Trips', mobileLabel: 'Explore', icon: Compass },
  { id: 'create', label: 'Create a Trip', mobileLabel: 'Create', icon: PlusCircle, requiresAuth: true },
  { id: 'my-trips', label: 'My Trips', mobileLabel: 'Trips', icon: Route, requiresAuth: true },
  { id: 'calculator', label: 'Fare Calculator', mobileLabel: 'Fare', icon: Calculator },
  { id: 'wallet', label: 'Demo Wallet', mobileLabel: 'Wallet', icon: Wallet, requiresAuth: true },
  { id: 'safety', label: 'Safety & Support', mobileLabel: 'Safety', icon: ShieldAlert, requiresAuth: true },
  { id: 'admin', label: 'Admin Console', mobileLabel: 'Admin', icon: ShieldCheck, requiresAuth: true },
];

export function AppShell({
  currentPage,
  onNavigate,
  user,
  unreadCount,
  notifications,
  onRefreshNotifications,
  onMarkAllRead,
  onLogout,
  children,
}: AppShellProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleSidebarItems = SIDEBAR_ITEMS.filter((item) => {
    if (item.requiresAuth && !user) return false;
    return true;
  });

  const mobileTabs: NavItem[] = user
    ? [
        SIDEBAR_ITEMS[0], // Dashboard
        SIDEBAR_ITEMS[1], // Explore
        SIDEBAR_ITEMS[2], // Create
        SIDEBAR_ITEMS[3], // My Trips
        SIDEBAR_ITEMS[6], // Safety
      ]
    : [
        { id: 'landing', label: 'Home', mobileLabel: 'Home', icon: Home },
        SIDEBAR_ITEMS[1], // Explore
        SIDEBAR_ITEMS[4], // Fare Calculator
        { id: 'auth', label: 'Sign In', mobileLabel: 'Account', icon: LogIn },
      ];

  const handleToggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && user) {
      await onRefreshNotifications();
    }
  };

  const pageTitleMap: Record<AppPage, string> = {
    landing: 'Home',
    auth: 'Account Sign In',
    dashboard: 'Dashboard',
    explore: 'Explore Trips',
    create: 'Create a Trip',
    'my-trips': 'My Trips & Requests',
    calculator: 'Fare Calculator',
    wallet: 'Demo Wallet',
    safety: 'Safety & Support',
    admin: 'Admin Dashboard',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0B1E3D] text-white border-r border-slate-800/80 min-h-screen sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-white/10">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-left focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
          >
            <DuoLogo variant="dark" showSlogan size="md" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Landing Overview</span>
          </button>

          {visibleSidebarItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          {user ? (
            <div className="space-y-3">
              <div className="px-2">
                <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
                <p className="text-xs text-cyan-200/80 truncate">{user.email}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Role: {user.role === 'admin' ? 'Administrator' : 'Traveller'}
                </p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Mobile + Desktop Workspace Header) */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'landing')}
              className="lg:hidden focus-visible:outline-2 focus-visible:outline-blue-600 rounded-md"
            >
              <DuoLogo variant="light" size="sm" />
            </button>
            <div className="hidden lg:flex items-center gap-2 text-sm">
              <span className="text-slate-400">DUO Platform</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{pageTitleMap[currentPage]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={handleToggleNotifications}
                    aria-label="Open notifications"
                    className="relative inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-blue-600 text-white text-[11px] font-mono-num font-semibold flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900">Notifications</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={onMarkAllRead}
                            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                          >
                            Mark all read
                          </button>
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            aria-label="Close notifications"
                            className="p-1 text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <p className="p-4 text-sm text-slate-500 text-center">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`p-3.5 text-sm ${n.isRead ? 'bg-white' : 'bg-blue-50/60'}`}
                            >
                              <p className="font-semibold text-slate-900">{n.title}</p>
                              <p className="text-slate-600 text-xs mt-0.5">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick mobile shortcuts for Wallet/Calculator/Admin */}
                <div className="flex lg:hidden items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('wallet')}
                    aria-label="Demo Wallet"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 bg-white text-slate-700"
                  >
                    <Wallet className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    aria-label="Admin Console"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 bg-white text-slate-700"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    aria-label="Sign Out"
                    className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 bg-white text-slate-700"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('create')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Create a Trip</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white border-t border-slate-200 flex items-center justify-around px-1"
        aria-label="Mobile Navigation"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[44px] px-2 py-1 rounded-lg transition-colors ${
                active ? 'text-blue-700 font-semibold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
