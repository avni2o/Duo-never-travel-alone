import { useState, type FormEvent } from 'react';
import { Bike, Car, Loader2, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api.ts';
import type { AppPage } from '../types/duo.ts';

interface CreateTripPageProps {
  onNavigate: (page: AppPage) => void;
}

export function CreateTripPage({ onNavigate }: CreateTripPageProps) {
  const [pickupLocation, setPickupLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [stopInput, setStopInput] = useState('');
  const [intermediateStops, setIntermediateStops] = useState<string[]>([]);
  const [travelDate, setTravelDate] = useState('2026-12-20');
  const [departureTime, setDepartureTime] = useState('08:00');
  const [vehicleType, setVehicleType] = useState<'Car' | 'Bike'>('Car');
  const [availableSeats, setAvailableSeats] = useState(3);
  const [estimatedTotalCost, setEstimatedTotalCost] = useState(600);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleVehicleChange = (type: 'Car' | 'Bike') => {
    setVehicleType(type);
    if (type === 'Bike') {
      setAvailableSeats(1);
    } else if (availableSeats < 1 || availableSeats > 6) {
      setAvailableSeats(3);
    }
  };

  const handleAddStop = () => {
    const trimmed = stopInput.trim();
    if (!trimmed) return;
    if (!intermediateStops.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setIntermediateStops((prev) => [...prev, trimmed]);
    }
    setStopInput('');
  };

  const handleRemoveStop = (index: number) => {
    setIntermediateStops((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (pickupLocation.trim().length < 2 || destination.trim().length < 2) {
      setError('Please enter both pickup location and destination.');
      return;
    }
    if (pickupLocation.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError('Pickup location and destination must be different.');
      return;
    }

    setSubmitting(true);
    try {
      await api.createTrip({
        pickupLocation: pickupLocation.trim(),
        destination: destination.trim(),
        intermediateStops,
        travelDate,
        departureTime,
        vehicleType,
        availableSeats,
        estimatedTotalCost: Number(estimatedTotalCost),
        notes: notes.trim(),
      });
      setSuccess('Trip published to database! Redirecting to My Trips...');
      setTimeout(() => onNavigate('my-trips'), 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create trip.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalTravellers = availableSeats + 1;
  const perPersonEstimate = Math.round(Math.max(0, Number(estimatedTotalCost) || 0) / totalTravellers);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">Create a Trip</h1>
        <p className="text-sm text-slate-600 mt-1">
          Publish your upcoming route so fellow commuters along your corridor can request a seat.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-5"
        >
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              {success}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-pickup" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pickup Location
              </label>
              <input
                id="create-pickup"
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="e.g. Mau"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="create-dest" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Destination
              </label>
              <input
                id="create-dest"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Varanasi"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Intermediate Stops */}
          <div>
            <label htmlFor="create-stop" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Intermediate Stops (Enables Partial-Route Matching)
            </label>
            <div className="flex gap-2">
              <input
                id="create-stop"
                type="text"
                value={stopInput}
                onChange={(e) => setStopInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddStop();
                  }
                }}
                placeholder="Add stop town (e.g. Ghazipur, Saidpur)"
                className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleAddStop}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Stop</span>
              </button>
            </div>

            {intermediateStops.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {intermediateStops.map((stop, idx) => (
                  <div
                    key={`${stop}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800"
                  >
                    <span>{stop}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveStop(idx)}
                      aria-label={`Remove ${stop}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="create-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Travel Date
              </label>
              <input
                id="create-date"
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="create-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Departure Time
              </label>
              <input
                id="create-time"
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">Vehicle Type</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleVehicleChange('Car')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
                    vehicleType === 'Car'
                      ? 'bg-white text-[#0B1E3D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  <span>Car</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleVehicleChange('Bike')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
                    vehicleType === 'Bike'
                      ? 'bg-white text-[#0B1E3D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  <span>Bike</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="create-seats" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Available Seats
              </label>
              <input
                id="create-seats"
                type="number"
                min={1}
                max={vehicleType === 'Bike' ? 1 : 6}
                value={availableSeats}
                disabled={vehicleType === 'Bike'}
                onChange={(e) => setAvailableSeats(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num disabled:bg-slate-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="create-cost" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Est. Total Travel Cost (₹)
              </label>
              <input
                id="create-cost"
                type="number"
                min={0}
                max={100000}
                value={estimatedTotalCost}
                onChange={(e) => setEstimatedTotalCost(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Additional Trip Information
            </label>
            <textarea
              id="create-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pickup landmark, helmet availability, luggage space, or highway preference..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Publish Trip</span>
            </button>
          </div>
        </form>

        {/* Live Route & Cost Share Preview */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0B1E3D]">Live Trip Preview</h2>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Route Corridor</p>
              <p className="font-display font-bold text-slate-900 mt-0.5">
                {pickupLocation || 'Pickup'} → {destination || 'Destination'}
              </p>
              {intermediateStops.length > 0 && (
                <p className="text-xs text-slate-600 mt-1">
                  Stops: {intermediateStops.join(' · ')}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Schedule</p>
                <p className="font-mono-num font-semibold text-slate-900 mt-0.5">
                  {travelDate} · {departureTime}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Vehicle &amp; Seats</p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {vehicleType} · {availableSeats} open
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-500">Estimated Cost Split ({totalTravellers} travellers)</p>
              <p className="font-display text-2xl font-bold text-blue-700 font-mono-num mt-1">
                ₹{perPersonEstimate} <span className="text-xs font-normal text-slate-500">/ person</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Indicative fuel/toll sharing estimate only — not a binding commercial fare.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
