import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Calculator,
  Car,
  CheckCircle2,
  Compass,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DuoLogo } from '../components/DuoLogo.tsx';
import { api } from '../services/api.ts';
import type { AppPage, TripItem, UserProfile } from '../types/duo.ts';

interface LandingPageProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
}

export function LandingPage({ user, onNavigate }: LandingPageProps) {
  const [sampleTrips, setSampleTrips] = useState<TripItem[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .searchTrips({})
      .then((res) => {
        if (active) setSampleTrips(res.trips.slice(0, 4));
      })
      .catch(() => {
        // Silent fallback on landing preview
      })
      .finally(() => {
        if (active) setLoadingTrips(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0"
          >
            <DuoLogo variant="light" size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#corridors" className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0">
              Active Routes
            </a>
            <a href="#benefits" className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0">
              Benefits
            </a>
            <a href="#safety" className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0">
              Safety
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
              className="px-4 py-2 rounded-lg bg-[#0B1E3D] hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-blue-700">
                  DUO Travel Partner &amp; Ride Sharing Platform
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0B1E3D] leading-[1.12] [text-wrap:balance]">
                  Don&apos;t Travel Alone. Share the Journey.
                </h1>
              </div>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Connect with verified fellow commuters and students heading toward the same or
                overlapping route across Mau, Azamgarh, Varanasi, Gorakhpur, and Lucknow. Split
                estimated travel costs transparently and commute together safely.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" />
                  <span>Explore Trips</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'create' : 'auth')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4 text-cyan-600" />
                  <span>Create a Trip</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('calculator')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap"
                >
                  <Calculator className="w-4 h-4" />
                  <span>Fare Calculator</span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="font-display text-xl font-bold text-[#0B1E3D] font-mono-num">
                    Bike &amp; Car
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Flexible vehicle modes</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-[#0B1E3D] font-mono-num">
                    Stop Match
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Same &amp; partial routes</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-[#0B1E3D] font-mono-num">
                    Cost Split
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Transparent share math</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-[#0B1E3D] via-blue-800 to-cyan-600 min-h-[280px] lg:h-full">
                <img
                  src="/src/assets/images/hero_duo_journey_1797211620540.jpg"
                  alt="DUO intercity carpool journey along a sunlit Uttar Pradesh highway"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E3D]/85 via-[#0B1E3D]/20 to-transparent flex flex-col justify-end p-6 text-white">
                  <p className="text-xs font-medium text-cyan-200">
                    Eastern Uttar Pradesh Intercity Network
                  </p>
                  <p className="font-display text-lg font-bold mt-1">
                    Mau · Azamgarh · Varanasi · Gorakhpur · Lucknow
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Sample Corridors */}
        <section id="corridors" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
                Upcoming Sample Corridors
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Live demo trips seeded in PostgreSQL to explore direct and intermediate-stop matching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>Search all trips</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loadingTrips ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="h-36 rounded-xl border border-slate-200 bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {sampleTrips.map((trip) => (
                <article
                  key={trip.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        {trip.vehicleType === 'Bike' ? (
                          <Bike className="w-3.5 h-3.5 text-cyan-600" />
                        ) : (
                          <Car className="w-3.5 h-3.5 text-blue-700" />
                        )}
                        {trip.vehicleType}
                        <span aria-hidden="true">·</span>
                        <span>{trip.travelDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trip.departureTime}</span>
                      </span>
                      {trip.isDemo && <span className="text-cyan-700 font-medium">Sample Demo Ride</span>}
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#0B1E3D] mt-2">
                      {trip.pickupLocation} → {trip.destination}
                    </h3>

                    {trip.intermediateStops.length > 0 && (
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Via {trip.intermediateStops.join(' · ')}</span>
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4 text-sm">
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">{trip.creatorName}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {trip.availableSeats} {trip.availableSeats === 1 ? 'seat' : 'seats'} open
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num font-bold text-[#0B1E3D]">
                        ₹{trip.estimatedSharePerPerson} est.
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('explore')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-700 hover:text-white text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        View
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* How DUO Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-b border-slate-200">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
              How DUO Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Three straightforward steps to publish an empty seat or join a verified co-traveller
              along your highway corridor.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-3">
              <p className="font-display text-sm font-bold text-blue-700">01. Publish or Search</p>
              <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                List Your Route &amp; Stops
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Drivers enter pickup, destination, intermediate towns, date, vehicle type (Bike or
                Car), seats, and estimated fuel cost.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-3">
              <p className="font-display text-sm font-bold text-blue-700">02. Match &amp; Request</p>
              <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                Direct &amp; Partial Route Matching
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Passengers match both end-to-end routes and intermediate stops, send one-click join
                requests, and wait for creator approval.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-3">
              <p className="font-display text-sm font-bold text-blue-700">03. Share &amp; Confirm</p>
              <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                Split Costs &amp; Complete Safely
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Seat counts update automatically on acceptance. Both driver and passenger confirm
                ride completion when the journey ends.
              </p>
            </div>
          </div>
        </section>

        {/* Benefits of Ride Sharing */}
        <section id="benefits" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 border-b border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                <img
                  src="/src/assets/images/trip_car_highway_1797211619089.jpg"
                  alt="Shared intercity car travel on open highway"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                <img
                  src="/src/assets/images/trip_bike_touring_1797211620721.jpg"
                  alt="Two-wheeler commuter motorcycle with two helmets"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
                Why Students &amp; Daily Commuters Choose DUO
              </h2>
              <ul className="space-y-3.5 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1E3D]">Lower Per-Person Travel Expense:</strong>{' '}
                    Share estimated fuel and toll costs across empty bike pillion or car seats.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1E3D]">Safer Companionship:</strong> Travel alongside
                    known college peers and regional commuters instead of travelling solo.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1E3D]">Fewer Empty Vehicles on Highways:</strong>{' '}
                    Fill existing seats on Mau–Varanasi, Gorakhpur, and Lucknow corridors.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Safety & Academic Prototype Transparency */}
        <section id="safety" className="bg-slate-50 border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
                <ShieldCheck className="w-4 h-4" />
                <span>Safety First · Academic Prototype Standards</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
                Transparent Safety Controls Without Sensitive Data Collection
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                DUO includes emergency contact records, dual ride-completion confirmation, role-based
                admin moderation, and an in-app complaint workflow. As an academic diploma prototype,
                profile verification is simulated—we never collect Aadhaar numbers, biometric data,
                or real financial card credentials.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'safety' : 'auth')}
                  className="px-4 py-2.5 rounded-lg bg-[#0B1E3D] hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  View Safety Guidelines
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white aspect-video">
                <img
                  src="/src/assets/images/safety_verification_still_1797211620931.jpg"
                  alt="Route navigation phone beside vehicle keys and protective helmet"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0B1E3D] text-slate-300 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <DuoLogo variant="dark" showSlogan size="sm" />
            <p className="text-xs text-slate-400 max-w-md pt-1">
              Academic Final-Year Diploma Project — Department of Computer Science &amp; Engineering,
              Government Polytechnic College, Mau, Uttar Pradesh. Not a commercial transport service.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-300">
            <button type="button" onClick={() => onNavigate('explore')} className="hover:text-white">
              Explore Trips
            </button>
            <button type="button" onClick={() => onNavigate('calculator')} className="hover:text-white">
              Fare Calculator
            </button>
            <button type="button" onClick={() => onNavigate('auth')} className="hover:text-white">
              Account Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
