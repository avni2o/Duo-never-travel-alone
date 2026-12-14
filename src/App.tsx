import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AppShell } from './components/AppShell.tsx';
import { auth, logOutAll } from './lib/firebase.ts';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CreateTripPage } from './pages/CreateTripPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { DemoWalletPage } from './pages/DemoWalletPage.tsx';
import { ExploreTripsPage } from './pages/ExploreTripsPage.tsx';
import { FareCalculatorPage } from './pages/FareCalculatorPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { MyTripsPage } from './pages/MyTripsPage.tsx';
import { SafetySupportPage } from './pages/SafetySupportPage.tsx';
import { api } from './services/api.ts';
import type { AppPage, NotificationItem, UserProfile } from './types/duo.ts';

const PROTECTED_PAGES: AppPage[] = [
  'dashboard',
  'create',
  'my-trips',
  'wallet',
  'safety',
  'admin',
];

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshProfile = useCallback(async () => {
    try {
      const me = await api.getMe();
      setUser(me.user);
      setUnreadCount(me.unreadNotifications);
    } catch {
      // Not authenticated
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.notifications.filter((n) => !n.isRead).length);
    } catch {
      // Ignore
    }
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const me = await api.getMe();
          setUser(me.user);
          setUnreadCount(me.unreadNotifications);
        } catch {
          setUser(null);
        }
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const handleNavigate = (page: AppPage) => {
    if (PROTECTED_PAGES.includes(page) && !user) {
      setCurrentPage('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = async (loggedUser: UserProfile) => {
    setUser(loggedUser);
    setCurrentPage('dashboard');
    await refreshProfile();
    await refreshNotifications();
  };

  const handleLogout = async () => {
    await logOutAll();
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
    setCurrentPage('landing');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">Loading DUO platform...</div>
      </div>
    );
  }

  if (currentPage === 'landing') {
    return <LandingPage user={user} onNavigate={handleNavigate} />;
  }

  if (currentPage === 'auth') {
    return <AuthPage onAuthSuccess={handleAuthSuccess} onNavigate={handleNavigate} />;
  }

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      user={user}
      unreadCount={unreadCount}
      notifications={notifications}
      onRefreshNotifications={refreshNotifications}
      onMarkAllRead={handleMarkAllRead}
      onLogout={handleLogout}
    >
      {currentPage === 'dashboard' && user && (
        <DashboardPage user={user} onNavigate={handleNavigate} />
      )}
      {currentPage === 'explore' && (
        <ExploreTripsPage user={user} onNavigate={handleNavigate} />
      )}
      {currentPage === 'create' && user && (
        <CreateTripPage onNavigate={handleNavigate} />
      )}
      {currentPage === 'my-trips' && user && (
        <MyTripsPage onNavigate={handleNavigate} />
      )}
      {currentPage === 'calculator' && <FareCalculatorPage />}
      {currentPage === 'wallet' && user && (
        <DemoWalletPage onBalanceChange={refreshProfile} />
      )}
      {currentPage === 'safety' && user && (
        <SafetySupportPage user={user} onUserUpdated={setUser} />
      )}
      {currentPage === 'admin' && user && (
        <AdminDashboardPage user={user} onUserUpdated={setUser} />
      )}
    </AppShell>
  );
}
