import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bike,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api.ts';
import type { AppPage, TripItem, UserProfile } from '../types/duo.ts';

interface ExploreTripsPageProps {
  user: UserProfile | null;
  onNavigate: (page: AppPage) => void;
}

export function ExploreTripsPage({ user, onNavigate }: ExploreTripsPageProps) {
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [vehicleType, setVehicleType] = useState<'All' | 'Car' | 'Bike'>('All');
  const [date, setDate] = useState('');

  const [trips, setTrips] = useState<TripItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Join Request Modal State
  const [selectedTrip, setSelectedTrip] = useState<TripItem | null>(null);
  const [boardingStop, setBoardingStop] = useState('');
  const [message, setMessage] = useState('');
  const [submittingJoin, setSubmittingJoin] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchTrips({
        pickup: pickup.trim(),
        destination: destination.trim(),
        vehicleType,
        date,
      });
      setTrips(res.trips);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trips.');
    } finally {
      setLoading(false);
    }
  }, [pickup, destination, vehicleType, date]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleClearFilters = () => {
    setPickup('');
    setDestination('');
    setVehicleType('All');
    setDate('');
  };

  const openJoinModal = (trip: TripItem) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    setSelectedTrip(trip);
    setBoardingStop(trip.pickupLocation);
    setMessage('');
    setJoinError(null);
  };

  const handleJoinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    setSubmittingJoin(true);
    setJoinError(null);
    try {
      await api.sendJoinRequest(selectedTrip.id, {
        boardingStop: boardingStop.trim() || selectedTrip.pickupLocation,
        message: message.trim(),
      });
      setBanner(
        `Join request sent for ${selectedTrip.pickupLocation} → ${selectedTrip.destination}.`,
      );
      setSelectedTrip(null);
      await fetchTrips();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not send join request.');
    } finally {
      setSubmittingJoin(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
            Explore &amp; Search Trips
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Matches both direct corridors and partial routes through intermediate stops.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(user ? 'create' : 'auth')}
          className="px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Offer a Ride
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="filter-pickup" className="block text-xs font-semibold text-slate-700 mb-1">
              Pickup / Boarding Stop
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="filter-pickup"
                type="text"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="e.g. Mau or Ghazipur"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-dest" className="block text-xs font-semibold text-slate-700 mb-1">
              Destination / Drop Stop
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="filter-dest"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Varanasi or Lucknow"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-date" className="block text-xs font-semibold text-slate-700 mb-1">
              Travel Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Car', 'Bike'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicleType(type)}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    vehicleType === type
                      ? 'bg-white text-[#0B1E3D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(pickup || destination || vehicleType !== 'All' || date) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">
              Showing {trips.length} matching {trips.length === 1 ? 'trip' : 'trips'}
            </span>
            <button
              type="button"
              onClick={handleClearFilters}
              className="font-semibold text-blue-700 hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {banner && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-4"
        >
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-[#0B1E3D]">No matching rides found</p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try clearing your date filter or searching by a major town along your corridor, or post
            your own trip so other travellers can join you.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => onNavigate(user ? 'create' : 'auth')}
              className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
            >
              Create a Trip
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trips.map((trip) => (
            <article
              key={trip.id}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    {trip.vehicleType === 'Bike' ? (
                      <Bike className="w-4 h-4 text-cyan-600" />
                    ) : (
                      <Car className="w-4 h-4 text-blue-700" />
                    )}
                    <span>{trip.vehicleType}</span>
                    {trip.matchType === 'partial' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-700 font-semibold">Partial Route Match</span>
                      </>
                    )}
                    {trip.matchType === 'exact' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold">Direct Route Match</span>
                      </>
                    )}
                  </div>
                  {trip.isDemo && (
                    <span className="text-cyan-700 font-medium">Sample Demo Data</span>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                    {trip.pickupLocation} → {trip.destination}
                  </h2>
                  {trip.intermediateStops.length > 0 && (
                    <p className="text-xs text-slate-600 mt-1">
                      Intermediate stops: {trip.intermediateStops.join(' → ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {trip.travelDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {trip.departureTime}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {trip.availableSeats} / {trip.totalSeats} seats available
                  </span>
                </div>

                {trip.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                    {trip.notes}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">{trip.creatorName}</p>
                  <p className="text-[11px] text-slate-500">
                    Prototype Profile Verified · Est. share{' '}
                    <span className="font-mono-num font-semibold text-[#0B1E3D]">
                      ₹{trip.estimatedSharePerPerson}
                    </span>
                    /person
                  </p>
                </div>

                <div className="shrink-0">
                  {trip.isOwner ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('my-trips')}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Manage Trip
                    </button>
                  ) : trip.myRequestStatus === 'accepted' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Joined
                    </span>
                  ) : trip.myRequestStatus === 'pending' ? (
                    <span className="text-xs font-semibold text-amber-700">Request Pending</span>
                  ) : trip.myRequestStatus === 'rejected' ? (
                    <span className="text-xs font-semibold text-slate-500">Request Declined</span>
                  ) : trip.availableSeats <= 0 ? (
                    <span className="text-xs font-semibold text-slate-400">Full</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openJoinModal(trip)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Request to Join</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Join Request Modal */}
      {selectedTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="join-modal-title" className="font-display text-lg font-bold text-[#0B1E3D]">
                  Request to Join Ride
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedTrip.pickupLocation} → {selectedTrip.destination} ({selectedTrip.travelDate})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrip(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {joinError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label htmlFor="boarding-stop" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Your Boarding Stop
                </label>
                <select
                  id="boarding-stop"
                  value={boardingStop}
                  onChange={(e) => setBoardingStop(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                >
                  <option value={selectedTrip.pickupLocation}>
                    {selectedTrip.pickupLocation} (Origin)
                  </option>
                  {selectedTrip.intermediateStops.map((stop) => (
                    <option key={stop} value={stop}>
                      {stop} (Intermediate Stop)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="join-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Message to Driver (Optional)
                </label>
                <textarea
                  id="join-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Mention your pickup landmark or luggage details..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <p className="text-[11px] text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200">
                Indicative shared cost estimate: <strong className="font-mono-num">₹{selectedTrip.estimatedSharePerPerson}</strong> per person. No online payment is charged.
              </p>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedTrip(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingJoin}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {submittingJoin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Send Request</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
