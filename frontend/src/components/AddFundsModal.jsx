import React, { useState } from 'react';
import { X, PlusCircle, Coins, Flame } from 'lucide-react';
import { addAdminFunds } from '../services/api';

export default function AddFundsModal({
  wallets = [],
  onClose,
  onSuccess
}) {
  const defaultWallet =
    wallets.find((w) => w.type === 'TREASURY' || w.type === 'HOT_WALLET')?.address || '';

  const [walletAddress, setWalletAddress] = useState(defaultWallet);
  const [amountUSDT, setAmountUSDT] = useState('10000');
  const [amountTRX, setAmountTRX] = useState('500');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await addAdminFunds({
        walletAddress: walletAddress || undefined,
        amountUSDT: Number(amountUSDT),
        amountTRX: Number(amountTRX) || 0,
        note
      });
      if (onSuccess) await onSuccess(res);
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to add funds');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#131B2E] border border-slate-700 rounded-2xl p-6 shadow-2xl relative text-xs space-y-4">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <span>Add Funds to Admin Panel</span>
          </h3>
          <p className="text-slate-400 mt-1">
            Add any custom USDT &amp; TRX amount to your Admin Treasury or platform wallet for user payouts.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Target Admin / Platform Wallet</label>
            <select
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-500"
            >
              <option value="">Auto-Select / Create Admin Treasury Wallet</option>
              {wallets.map((w) => (
                <option key={w.address} value={w.address}>
                  {w.label} ({w.type}) — ${Number(w.balanceUSDT || 0).toLocaleString()} USDT
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-slate-300 font-semibold mb-1.5">
              <Coins className="w-3.5 h-3.5 text-emerald-400" />
              <span>USDT Amount to Add</span>
            </label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              value={amountUSDT}
              onChange={(e) => setAmountUSDT(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-base font-bold focus:outline-none focus:border-emerald-500"
            />
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {[1000, 5000, 25000, 100000, 500000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountUSDT(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono"
                >
                  +${preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-slate-300 font-semibold mb-1.5">
              <Flame className="w-3.5 h-3.5 text-red-400" />
              <span>TRX Gas Amount (Optional)</span>
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={amountTRX}
              onChange={(e) => setAmountTRX(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Note (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Admin liquidity top-up"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
            >
              {loading ? 'Adding Funds...' : `Add +$${Number(amountUSDT || 0).toLocaleString()} USDT`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
