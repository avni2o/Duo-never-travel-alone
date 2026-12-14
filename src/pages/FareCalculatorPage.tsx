import { useState } from 'react';
import { Calculator, Info } from 'lucide-react';

export function FareCalculatorPage() {
  const [estimatedTripCost, setEstimatedTripCost] = useState(900);
  const [availableSeats, setAvailableSeats] = useState(3);
  const [travellers, setTravellers] = useState(3);

  const safeCost = Math.max(0, Number(estimatedTripCost) || 0);
  const maxPeople = Math.max(1, availableSeats + 1);
  const activeTravellers = Math.min(Math.max(1, travellers), maxPeople);

  const perPersonCost = Math.round(safeCost / activeTravellers);
  const fullCapacityShare = Math.round(safeCost / maxPeople);
  const savingsVsSolo = Math.max(0, safeCost - perPersonCost);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">
          Indicative Fare Calculator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Estimate fair per-person fuel and toll contributions before proposing or joining a ride.
        </p>
      </div>

      <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyan-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-800">
          <strong>Estimated Cost-Sharing Calculation Only:</strong> This calculator provides an
          indicative split of travel expenses for academic prototype demonstration. It is not a
          commercial taxi fare or real payment transaction.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-5">
          <div>
            <label htmlFor="calc-cost" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Estimated Total Trip Cost (Fuel + Toll in ₹)
            </label>
            <input
              id="calc-cost"
              type="number"
              min={0}
              max={100000}
              value={estimatedTripCost}
              onChange={(e) => setEstimatedTripCost(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="calc-seats" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Available Passenger Seats Offered ({availableSeats} seats · max {maxPeople} total people)
            </label>
            <input
              id="calc-seats"
              type="range"
              min={1}
              max={6}
              value={availableSeats}
              onChange={(e) => {
                const nextSeats = Number(e.target.value);
                setAvailableSeats(nextSeats);
                if (travellers > nextSeats + 1) setTravellers(nextSeats + 1);
              }}
              className="w-full accent-blue-700"
            />
            <div className="flex justify-between text-[11px] font-mono-num text-slate-500 mt-1">
              <span>1 seat (Bike)</span>
              <span>3 seats (Car)</span>
              <span>6 seats (MPV)</span>
            </div>
          </div>

          <div>
            <label htmlFor="calc-travellers" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Number of Travellers Sharing (Driver + Passengers: {activeTravellers})
            </label>
            <input
              id="calc-travellers"
              type="range"
              min={1}
              max={maxPeople}
              value={activeTravellers}
              onChange={(e) => setTravellers(Number(e.target.value))}
              className="w-full accent-cyan-600"
            />
            <div className="flex justify-between text-[11px] font-mono-num text-slate-500 mt-1">
              <span>1 (Solo)</span>
              <span>{maxPeople} (Full Vehicle)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0B1E3D] text-white rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold">
            <Calculator className="w-4 h-4" />
            <span>Estimated Share Summary</span>
          </div>

          <div>
            <p className="text-xs text-slate-300">Indicative Cost Per Traveller</p>
            <p className="font-display text-4xl font-extrabold font-mono-num mt-1">
              ₹{perPersonCost}
            </p>
          </div>

          <div className="pt-4 border-t border-white/15 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Total Trip Estimate</span>
              <span className="font-mono-num font-semibold">₹{safeCost}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Travellers Splitting</span>
              <span className="font-mono-num font-semibold">{activeTravellers} people</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">If All {maxPeople} Seats Filled</span>
              <span className="font-mono-num font-semibold text-cyan-300">
                ₹{fullCapacityShare} / person
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Estimated Saving vs Solo</span>
              <span className="font-mono-num font-semibold text-emerald-300">
                ₹{savingsVsSolo}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
