import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Calculator,
  Car,
  Compass,
  PlusCircle,
  Route,
  Wallet,
} from 'lucide-react';
import { DuoLogo } from '../components/DuoLogo.tsx';
import { api } from '../services/api.ts';
import type { AppPage, DashboardData, UserProfile } from '../types/duo.ts';

interface DashboardPageProps {
  user: UserProfile;
  onNavigate: (page: AppPage) => void;
}

export function DashboardPage({ user, onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDashboard()
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kpis = data
    ? [
        { label: 'Total Trips', value: data.stats.totalTrips, sub: 'Across network' },
        { label: 'Available Trips', value: data.stats.availableTrips, sub: 'Open seats ready' },
        { label: 'My Created Trips', value: data.stats.myCreatedTrips, sub: 'Hosted by you' },
        { label: 'Join Requests', value: data.stats.joinRequests, sub: 'Submitted by you' },
        { label: 'Accepted Requests', value: data.stats.acceptedRequests, sub: 'Confirmed rides' },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#0B1E3D] text-white p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <DuoLogo variant="dark" size="sm" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold pt-1">
            Welcome back, {user.fullName}
          </h1>
          <p className="text-sm text-cyan-200">
            Don&apos;t Travel Alone. Share the Journey.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Trips</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create a Trip</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* KPI Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <section aria-label="Dashboard statistics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {kpis.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between"
            >
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D] font-mono-num mt-2">
                {item.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{item.sub}</p>
            </div>
          ))}
        </section>
      )}

      {/* Main Grid: Featured Trips + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                Available Upcoming Trips
              </h2>
              <p className="text-xs text-slate-500">
                Active journeys with seats ready to join
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : !data || data.featuredTrips.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500">No active trips found right now.</p>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
              >
                Create First Trip
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.featuredTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {trip.vehicleType === 'Bike' ? (
                        <Bike className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      ) : (
                        <Car className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      )}
                      <span>{trip.vehicleType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{trip.travelDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{trip.departureTime}</span>
                    </div>
                    <p className="font-display font-semibold text-slate-900 mt-0.5 truncate">
                      {trip.pickupLocation} → {trip.destination}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trip.creatorName} · {trip.availableSeats} seats left
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-600 text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-6">
          {/* Quick Utilities */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">Quick Tools</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('my-trips')}
                className="flex items-center justify-between px-4 py-3 rounded-lg border border-slate-200 hover:border-blue-300 text-sm font-medium text-slate-800 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Route className="w-4 h-4 text-blue-700" />
                  <span>Manage Requests &amp; Trips</span>
                </span>
                {data && data.stats.incomingPendingRequests > 0 && (
                  <span className="font-mono-num text-xs font-semibold text-blue-700">
                    {data.stats.incomingPendingRequests} pending
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('calculator')}
                className="flex items-center justify-between px-4 py-3 rounded-lg border border-slate-200 hover:border-blue-300 text-sm font-medium text-slate-800 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Calculator className="w-4 h-4 text-cyan-600" />
                  <span>Estimate Shared Fare</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="flex items-center justify-between px-4 py-3 rounded-lg border border-slate-200 hover:border-blue-300 text-sm font-medium text-slate-800 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 text-blue-700" />
                  <span>Demo Wallet Balance</span>
                </span>
                <span className="font-mono-num text-xs font-semibold text-slate-700">
                  ₹{user.demoWalletBalance}
                </span>
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">Recent Activity</h2>
            {loading ? (
              <div className="h-32 rounded-lg bg-slate-100 animate-pulse" />
            ) : !data || data.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">
                No activity recorded yet. Create or join a trip to get started.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentActivity.slice(0, 5).map((item) => (
                  <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
