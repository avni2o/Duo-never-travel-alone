import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Info, Loader2, Wallet } from 'lucide-react';
import { api } from '../services/api.ts';
import type { WalletTransaction } from '../types/duo.ts';

interface DemoWalletPageProps {
  onBalanceChange: () => Promise<void>;
}

export function DemoWalletPage({ onBalanceChange }: DemoWalletPageProps) {
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [txType, setTxType] = useState<'credit' | 'debit'>('credit');
  const [amount, setAmount] = useState(300);
  const [description, setDescription] = useState('Simulated Mau–Varanasi cost share');
  const [submitting, setSubmitting] = useState(false);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWallet();
      setBalance(res.demoWalletBalance);
      setTransactions(res.transactions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load demo wallet.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleRecordEntry = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await api.createDemoTransaction({
        type: txType,
        amount: Number(amount),
        description: description.trim(),
      });
      setBalance(res.demoWalletBalance);
      setSuccess(`Demo ${txType} entry of ₹${amount} recorded.`);
      await loadWallet();
      await onBalanceChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record demo transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1E3D]">Demo Wallet</h1>
        <p className="text-sm text-slate-600 mt-1">
          Simulated ledger interface demonstrating how ride cost-sharing entries appear.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-900">
          <strong>Demo-Only Academic Prototype:</strong> All balances and transactions shown here
          are simulated test records stored in PostgreSQL. No real money, UPI, bank card, or
          payment gateway transfers occur.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* Balance Card */}
          <div className="rounded-xl bg-[#0B1E3D] text-white p-6 space-y-2">
            <div className="flex items-center justify-between text-xs text-cyan-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Wallet className="w-4 h-4" />
                <span>Simulated Demo Balance</span>
              </span>
              <span>Demo Only</span>
            </div>
            <p className="font-display text-4xl font-extrabold font-mono-num">
              {loading ? '---' : `₹${balance.toLocaleString('en-IN')}`}
            </p>
            <p className="text-xs text-slate-300">Virtual academic prototype credits</p>
          </div>

          {/* Simulate Entry Form */}
          <form
            onSubmit={handleRecordEntry}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-[#0B1E3D]">
              Log Demo Ledger Entry
            </h2>

            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTxType('credit')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  txType === 'credit'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Demo Credit (+)
              </button>
              <button
                type="button"
                onClick={() => setTxType('debit')}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  txType === 'debit'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Demo Debit (-)
              </button>
            </div>

            <div>
              <label htmlFor="wallet-amount" className="block text-xs font-semibold text-slate-700 mb-1">
                Simulated Amount (₹)
              </label>
              <input
                id="wallet-amount"
                type="number"
                min={1}
                max={50000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="wallet-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Entry Note
              </label>
              <input
                id="wallet-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Record Demo Entry</span>
            </button>
          </form>
        </div>

        {/* Transaction History */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0B1E3D]">
              Demo Transaction History
            </h2>
            <span className="text-xs text-slate-500 font-mono-num">
              {transactions.length} entries
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No demo transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.type === 'credit'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {tx.type === 'credit' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-slate-500 font-mono-num">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · Demo Only
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num text-sm font-bold shrink-0 ${
                      tx.type === 'credit' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'credit' ? '+' : '-'}₹{tx.amount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
