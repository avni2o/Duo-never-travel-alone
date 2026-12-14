import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bike,
  Car,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api.ts';
import type { AppPage, CreatedTripDetail, MyTripsData } from '../types/duo.ts';

interface MyTripsPageProps {
  onNavigate: (page: AppPage) => void;
}

export function MyTripsPage({ onNavigate }: MyTripsPageProps) {
  const [tab, setTab] = useState<'created' | 'joined' | 'requests' | 'history'>('created');
  const [data, setData] = useState<MyTripsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Edit Modal State
  const [editingTrip, setEditingTrip] = useState<CreatedTripDetail | null>(null);
  const [editPickup, setEditPickup] = useState('');
  const [editDest, setEditDest] = useState('');
  const [editStops, setEditStops] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSeats, setEditSeats] = useState(1);
  const [editCost, setEditCost] = useState(0);
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyTrips();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your trips.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRespond = async (requestId: number, action: 'accept' | 'reject') => {
    setBusyId(`req-${requestId}`);
    setError(null);
    setFeedback(null);
    try {
      await api.respondJoinRequest(requestId, action);
      setFeedback(
        action === 'accept'
          ? 'Join request accepted and available seats updated.'
          : 'Join request declined.',
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update join request.');
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdrawRequest = async (requestId: number) => {
    setBusyId(`withdraw-${requestId}`);
    setError(null);
    try {
      await api.cancelJoinRequest(requestId);
      setFeedback('Pending join request withdrawn.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not withdraw request.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelTrip = async (tripId: number) => {
    setBusyId(`cancel-${tripId}`);
    setError(null);
    try {
      await api.cancelTrip(tripId);
      setFeedback('Trip cancelled and pending requests closed.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel trip.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteTrip = async (tripId: number) => {
    setBusyId(`complete-${tripId}`);
    setError(null);
    try {
      await api.completeTrip(tripId);
      setFeedback('Trip marked completed! Joined passengers can now confirm completion.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not mark trip completed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCompletion = async (tripId: number) => {
    setBusyId(`confirm-${tripId}`);
    setError(null);
    try {
      await api.confirmTripCompletion(tripId);
      setFeedback('Ride completion confirmed!');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm completion.');
    } finally {
      setBusyId(null);
    }
  };

  const openEditModal = (trip: CreatedTripDetail) => {
    setEditingTrip(trip);
    setEditPickup(trip.pickupLocation);
    setEditDest(trip.destination);
    setEditStops(trip.intermediateStops.join(', '));
    setEditDate(trip.travelDate);
    setEditTime(trip.departureTime);
    setEditSeats(trip.totalSeats);
    setEditCost(trip.estimatedTotalCost);
    setEditNotes(trip.notes);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTrip) return;
    setSavingEdit(true);
    setError(null);
    try {
      await api.updateTrip(editingTrip.id, {
        pickupLocation: editPickup.trim(),
        destination: editDest.trim(),
        intermediateStops: editStops
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        travelDate: editDate,
        departureTime: editTime,
        totalSeats: Number(editSeats),
        estimatedTotalCost: Number(editCost),
        notes: editNotes.trim(),
      });
      setEditingTrip(null);
      setFeedback('Trip details updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update trip.');
    } finally {
      setSavingEdit(false);
    }
  };

  const activeCreated = (data?.createdTrips ?? []).filter((t) => t.status === 'active');
  const activeJoined = (data?.joinedTrips ?? []).filter((t) => t.status === 'active');
  const sentRequests = data?.sentRequests ?? [];
  const historyCreated = (data?.createdTrips ?? []).filter((t) => t.status !== 'active');
  const historyJoined = (data?.joinedTrips ?? []).filter((t) => t.status !== 'active');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
            My Trips &amp; Join Requests
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage trips you host, approve incoming passenger requests, and confirm ride completion.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          Create New Trip
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-xl">
        {[
          { id: 'created', label: `Created Trips (${activeCreated.length})` },
          { id: 'joined', label: `Joined Trips (${activeJoined.length})` },
          { id: 'requests', label: `Sent Requests (${sentRequests.length})` },
          { id: 'history', label: `Completed & Cancelled (${historyCreated.length + historyJoined.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-[#0B1E3D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* CREATED TRIPS */}
          {tab === 'created' && (
            <div className="space-y-5">
              {activeCreated.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm text-slate-600">You have no active created trips.</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('create')}
                    className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                  >
                    Create a Trip
                  </button>
                </div>
              ) : (
                activeCreated.map((trip) => (
                  <article
                    key={trip.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          {trip.vehicleType === 'Bike' ? (
                            <Bike className="w-4 h-4 text-cyan-600" />
                          ) : (
                            <Car className="w-4 h-4 text-blue-700" />
                          )}
                          <span>{trip.vehicleType}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{trip.travelDate}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{trip.departureTime}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num text-blue-700 font-semibold">
                            {trip.availableSeats} / {trip.totalSeats} seats open
                          </span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-[#0B1E3D] mt-1">
                          {trip.pickupLocation} → {trip.destination}
                        </h2>
                        {trip.intermediateStops.length > 0 && (
                          <p className="text-xs text-slate-600 mt-1">
                            Stops: {trip.intermediateStops.join(' → ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(trip)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `complete-${trip.id}`}
                          onClick={() => handleCompleteTrip(trip.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Completed</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `cancel-${trip.id}`}
                          onClick={() => handleCancelTrip(trip.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel Trip</span>
                        </button>
                      </div>
                    </div>

                    {/* Incoming Join Requests */}
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <h3 className="text-xs font-bold text-slate-700">
                        Incoming Join Requests ({trip.incomingRequests.length})
                      </h3>

                      {trip.incomingRequests.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No join requests received yet for this trip.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {trip.incomingRequests.map((reqItem) => (
                            <div
                              key={reqItem.id}
                              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-0.5">
                                <p className="text-sm font-semibold text-slate-900">
                                  {reqItem.passengerName}{' '}
                                  <span className="text-xs font-normal text-slate-500">
                                    ({reqItem.passengerEmail})
                                  </span>
                                </p>
                                <p className="text-xs text-slate-600">
                                  Boarding: {reqItem.boardingStop}
                                  {reqItem.message ? ` · "${reqItem.message}"` : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {reqItem.status === 'pending' ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={
                                        busyId === `req-${reqItem.id}` || trip.availableSeats <= 0
                                      }
                                      onClick={() => handleRespond(reqItem.id, 'accept')}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Accept</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyId === `req-${reqItem.id}`}
                                      onClick={() => handleRespond(reqItem.id, 'reject')}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>Reject</span>
                                    </button>
                                  </>
                                ) : (
                                  <span
                                    className={`text-xs font-semibold capitalize ${
                                      reqItem.status === 'accepted'
                                        ? 'text-emerald-700'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {reqItem.status}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* JOINED TRIPS */}
          {tab === 'joined' && (
            <div className="space-y-4">
              {activeJoined.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm text-slate-600">You have not joined any active rides yet.</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                  >
                    Explore Available Trips
                  </button>
                </div>
              ) : (
                activeJoined.map((trip) => (
                  <article
                    key={trip.participationId}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500">
                        {trip.vehicleType} · <span className="font-mono-num">{trip.travelDate}</span> ·{' '}
                        <span className="font-mono-num">{trip.departureTime}</span>
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
                        {trip.pickupLocation} → {trip.destination}
                      </h2>
                      <p className="text-xs text-slate-600">
                        Driver: <strong>{trip.driverName}</strong> · Est. total cost ₹
                        <span className="font-mono-num">{trip.estimatedTotalCost}</span>
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">
                      Confirmed Seat · Active Ride
                    </span>
                  </article>
                ))
              )}
            </div>
          )}

          {/* SENT REQUESTS */}
          {tab === 'requests' && (
            <div className="space-y-4">
              {sentRequests.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm text-slate-600">You have not sent any join requests yet.</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                  >
                    Search Trips
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {sentRequests.map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs text-slate-500">
                          {reqItem.vehicleType} · <span className="font-mono-num">{reqItem.travelDate}</span> · Driver: {reqItem.driverName}
                        </p>
                        <p className="font-display font-bold text-[#0B1E3D] mt-0.5">
                          {reqItem.pickupLocation} → {reqItem.destination}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Boarding at: {reqItem.boardingStop}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-semibold capitalize ${
                            reqItem.status === 'accepted'
                              ? 'text-emerald-700'
                              : reqItem.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {reqItem.status}
                        </span>
                        {reqItem.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === `withdraw-${reqItem.id}`}
                            onClick={() => handleWithdrawRequest(reqItem.id)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COMPLETED & CANCELLED HISTORY */}
          {tab === 'history' && (
            <div className="space-y-5">
              {historyCreated.length === 0 && historyJoined.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-sm text-slate-600">
                    Completed and cancelled trips will appear here.
                  </p>
                </div>
              ) : (
                <>
                  {historyCreated.map((trip) => (
                    <article
                      key={`hc-${trip.id}`}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            Hosted by You · <span className="font-mono-num">{trip.travelDate}</span>
                          </p>
                          <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                            {trip.pickupLocation} → {trip.destination}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            trip.status === 'completed' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {trip.status}
                        </span>
                      </div>

                      {trip.status === 'completed' && trip.passengers.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <p className="text-xs font-semibold text-slate-700">
                            Passenger Completion Confirmation:
                          </p>
                          {trip.passengers.map((p) => (
                            <p key={p.id} className="text-xs text-slate-600">
                              {p.userName}:{' '}
                              <span
                                className={
                                  p.passengerConfirmedCompletion
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-amber-700'
                                }
                              >
                                {p.passengerConfirmedCompletion
                                  ? 'Confirmed Ride Completion'
                                  : 'Awaiting Passenger Confirmation'}
                              </span>
                            </p>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}

                  {historyJoined.map((trip) => (
                    <article
                      key={`hj-${trip.participationId}`}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-slate-500">
                          Joined Ride · Driver: {trip.driverName} ·{' '}
                          <span className="font-mono-num">{trip.travelDate}</span>
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#0B1E3D]">
                          {trip.pickupLocation} → {trip.destination}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5 capitalize">
                          Trip Status: {trip.status}
                          {trip.creatorCompleted ? ' · Driver marked completed' : ''}
                        </p>
                      </div>

                      <div className="shrink-0">
                        {trip.status === 'completed' && !trip.passengerConfirmedCompletion ? (
                          <button
                            type="button"
                            disabled={busyId === `confirm-${trip.tripId}`}
                            onClick={() => handleConfirmCompletion(trip.tripId)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Confirm Completion</span>
                          </button>
                        ) : trip.passengerConfirmedCompletion ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Completion Confirmed</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500 capitalize">{trip.status}</span>
                        )}
                      </div>
                    </article>
                  ))}
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Edit Trip Modal */}
      {editingTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B1E3D]">Edit Trip Details</h2>
              <button type="button" onClick={() => setEditingTrip(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup</label>
                  <input
                    type="text"
                    value={editPickup}
                    onChange={(e) => setEditPickup(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destination</label>
                  <input
                    type="text"
                    value={editDest}
                    onChange={(e) => setEditDest(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Intermediate Stops (comma separated)
                </label>
                <input
                  type="text"
                  value={editStops}
                  onChange={(e) => setEditStops(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Seats</label>
                  <input
                    type="number"
                    min={Math.max(1, editingTrip.totalSeats - editingTrip.availableSeats)}
                    max={editingTrip.vehicleType === 'Bike' ? 1 : 6}
                    value={editSeats}
                    onChange={(e) => setEditSeats(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Total Cost (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editCost}
                    onChange={(e) => setEditCost(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTrip(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
