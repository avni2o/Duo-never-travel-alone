import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../services/api.ts';
import type { AdminOverviewData, UserProfile } from '../types/duo.ts';

interface AdminDashboardPageProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export function AdminDashboardPage({ user, onUserUpdated }: AdminDashboardPageProps) {
  const [adminStatus, setAdminStatus] = useState<{ isAdmin: boolean; requiresSetup: boolean } | null>(
    null,
  );
  const [passcode, setPasscode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const [tab, setTab] = useState<'users' | 'trips' | 'complaints'>('users');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusRes = await api.getAdminStatus();
      setAdminStatus(statusRes);
      if (statusRes.isAdmin) {
        const data = await api.getAdminOverview();
        setOverview(data);
        const notes: Record<number, string> = {};
        for (const c of data.complaints) {
          notes[c.id] = c.adminNote || '';
        }
        setNoteDrafts(notes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, user.role]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    setClaiming(true);
    try {
      const res = await api.claimAdmin(passcode);
      onUserUpdated(res.user);
      setPasscode('');
      await loadOverview();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Admin verification failed.');
    } finally {
      setClaiming(false);
    }
  };

  const handleToggleSuspend = async (targetId: number, currentSuspended: boolean) => {
    setError(null);
    try {
      await api.adminUpdateUser(targetId, { isSuspended: !currentSuspended });
      setFeedback(!currentSuspended ? 'User suspended.' : 'User reactivated.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleToggleRole = async (targetId: number, currentRole: string) => {
    setError(null);
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await api.adminUpdateUser(targetId, { role: nextRole });
      setFeedback(`User role updated to ${nextRole}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handleTripStatus = async (tripId: number, status: string) => {
    setError(null);
    try {
      await api.adminUpdateTripStatus(tripId, status);
      setFeedback(`Trip #${tripId} marked ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update trip.');
    }
  };

  const handleDeleteTrip = async (tripId: number) => {
    setError(null);
    try {
      await api.adminDeleteTrip(tripId);
      setFeedback(`Trip #${tripId} deleted.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete trip.');
    }
  };

  const handleUpdateComplaint = async (complaintId: number, status: string) => {
    setError(null);
    try {
      await api.adminUpdateComplaint(complaintId, {
        status,
        adminNote: noteDrafts[complaintId] ?? '',
      });
      setFeedback(`Complaint #${complaintId} updated to ${status.replace('_', ' ')}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update complaint.');
    }
  };

  if (loading && !overview && !adminStatus) {
    return <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />;
  }

  // Protected Admin Gate for non-admin users
  if (user.role !== 'admin' && !adminStatus?.isAdmin) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#0B1E3D]">
                Admin Access Protected
              </h1>
              <p className="text-xs text-slate-500">
                {adminStatus?.requiresSetup
                  ? 'First-run setup: choose an admin passcode to claim administrator access.'
                  : 'Enter your administrator passcode or sign in with the authorized owner Google account.'}
              </p>
            </div>
          </div>

          {claimError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {claimError}
            </div>
          )}

          <form onSubmit={handleClaimAdmin} className="space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {adminStatus?.requiresSetup ? 'Set Initial Admin Passcode' : 'Administrator Passcode'}
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={claiming}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0B1E3D] hover:bg-blue-800 text-white text-xs font-semibold"
            >
              {claiming ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>
                {adminStatus?.requiresSetup ? 'Claim Admin Access' : 'Verify Admin Access'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
          Admin Console
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage registered users, active rides, and support complaints across DUO.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {overview && (
        <>
          {/* Admin KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Registered Users</p>
              <p className="font-display text-3xl font-bold text-[#0B1E3D] font-mono-num mt-1">
                {overview.stats.totalUsers}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Trips</p>
              <p className="font-display text-3xl font-bold text-[#0B1E3D] font-mono-num mt-1">
                {overview.stats.totalTrips}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active Trips</p>
              <p className="font-display text-3xl font-bold text-blue-700 font-mono-num mt-1">
                {overview.stats.activeTrips}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Pending Complaints</p>
              <p className="font-display text-3xl font-bold text-amber-700 font-mono-num mt-1">
                {overview.stats.pendingComplaints}
              </p>
            </div>
          </div>

          {/* Management Tabs */}
          <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-xl">
            {[
              { id: 'users', label: `Users (${overview.users.length})` },
              { id: 'trips', label: `Trips (${overview.trips.length})` },
              { id: 'complaints', label: `Complaints (${overview.complaints.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-white text-[#0B1E3D] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Users Table */}
          {tab === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Account State</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold capitalize text-slate-700">
                        {u.role}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className={u.isSuspended ? 'text-red-700 font-semibold' : 'text-emerald-700'}>
                          {u.isSuspended ? 'Suspended' : u.isDemo ? 'Demo Driver' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {u.id !== user.id && !u.isDemo && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleRole(u.id, u.role)}
                              className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSuspend(u.id, u.isSuspended)}
                              className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {u.isSuspended ? 'Activate' : 'Suspend'}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Trips Table */}
          {tab === 'trips' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Route &amp; Date</th>
                    <th className="px-4 py-3 font-semibold">Creator</th>
                    <th className="px-4 py-3 font-semibold">Seats</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.trips.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {t.pickupLocation} → {t.destination}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-num">
                          {t.vehicleType} · {t.travelDate} · {t.departureTime}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{t.creatorName}</td>
                      <td className="px-4 py-3 text-xs font-mono-num">
                        {t.availableSeats}/{t.totalSeats}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold capitalize">{t.status}</td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {t.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleTripStatus(t.id, 'cancelled')}
                            className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteTrip(t.id)}
                          aria-label={`Delete trip ${t.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Complaints Table */}
          {tab === 'complaints' && (
            <div className="space-y-4">
              {overview.complaints.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  No complaints submitted across the platform.
                </div>
              ) : (
                overview.complaints.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{c.subject}</p>
                        <p className="text-xs text-slate-500">
                          {c.reporterName} ({c.reporterEmail}) · {c.category}
                        </p>
                      </div>
                      <span className="text-xs font-semibold capitalize text-blue-700">
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700">{c.description}</p>

                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                      <input
                        type="text"
                        value={noteDrafts[c.id] ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder="Optional resolution note for reporter..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUpdateComplaint(c.id, 'under_review')}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Under Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateComplaint(c.id, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Resolve
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
