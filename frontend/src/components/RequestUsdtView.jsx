import React, { useState, useEffect, useCallback } from 'react';
import {
  HandCoins,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { getFundRequests, createFundRequest } from '../services/api';

export default function RequestUsdtView({
  wallets,
  systemInfo,
  onRefreshAll
}) {
  const [requestType, setRequestType] = useState('TOPUP_REQUEST'); // 'TOPUP_REQUEST' | 'WITHDRAWAL_REQUEST'
  const [sourceAddress, setSourceAddress] = useState(wallets[0]?.address || '');
  const [targetAddress, setTargetAddress] = useState(wallets[0]?.address || '');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const [requests, setRequests] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadRequests = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await getFundRequests('ALL');
      setRequests(res.data || []);
    } catch (err) {
      console.error('Failed to load requests:', err);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    if (wallets.length > 0) {
      if (!sourceAddress) setSourceAddress(wallets[0].address);
      if (requestType === 'TOPUP_REQUEST' && !targetAddress) {
        setTargetAddress(wallets[0].address);
      }
    }
  }, [wallets, sourceAddress, targetAddress, requestType]);

  const handleTypeSwitch = (nextType) => {
    setRequestType(nextType);
    setMsg({ type: '', text: '' });
    if (nextType === 'TOPUP_REQUEST') {
      setTargetAddress(wallets[0]?.address || '');
    } else {
      setTargetAddress('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await createFundRequest({
        requestType,
        sourceAddress: requestType === 'WITHDRAWAL_REQUEST' ? sourceAddress : '',
        targetAddress: targetAddress.trim(),
        amount: Number(amount),
        note
      });
      setMsg({ type: 'success', text: res.message || 'Request submitted to Admin!' });
      setAmount('');
      setNote('');
      await loadRequests();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message || 'Failed to submit request' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <HandCoins className="w-5 h-5 text-cyan-400" />
          <span>Request USDT from Admin</span>
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Submit a fund top-up or withdrawal payout request. Admin will review and transfer USDT directly to the address.
        </p>
      </div>

      {/* Request Form Card */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleTypeSwitch('TOPUP_REQUEST')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              requestType === 'TOPUP_REQUEST'
                ? 'bg-cyan-500/10 border-cyan-400 text-white'
                : 'bg-[#0D121D] border-gray-800 text-gray-400 hover:border-gray-700'
            }`}
          >
            <div className="text-xs font-bold uppercase text-cyan-400">Option 1</div>
            <div className="text-sm font-bold text-white mt-0.5">Request Funds (Top-Up)</div>
            <div className="text-[11px] text-gray-400 mt-1">Admin sends USDT directly into your selected wallet.</div>
          </button>

          <button
            type="button"
            onClick={() => handleTypeSwitch('WITHDRAWAL_REQUEST')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              requestType === 'WITHDRAWAL_REQUEST'
                ? 'bg-cyan-500/10 border-cyan-400 text-white'
                : 'bg-[#0D121D] border-gray-800 text-gray-400 hover:border-gray-700'
            }`}
          >
            <div className="text-xs font-bold uppercase text-amber-400">Option 2</div>
            <div className="text-sm font-bold text-white mt-0.5">Withdrawal Payout Request</div>
            <div className="text-[11px] text-gray-400 mt-1">Request Admin to release payout from your balance to an external TRON address.</div>
          </button>
        </div>

        {msg.text && (
          <div
            className={`p-3.5 rounded-2xl border text-xs ${
              msg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {msg.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {requestType === 'WITHDRAWAL_REQUEST' ? (
            <div>
              <label className="block text-gray-300 font-medium mb-1.5">Your Source Wallet</label>
              <select
                value={sourceAddress}
                onChange={(e) => setSourceAddress(e.target.value)}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
              >
                {wallets.map((w) => (
                  <option key={w.address} value={w.address}>
                    {w.label} (${Number(w.balanceUSDT || 0).toFixed(2)} USDT)
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="block text-gray-300 font-medium mb-1.5">
              {requestType === 'TOPUP_REQUEST' ? 'Your Receiving Wallet Address' : 'Destination External TRON Address'}
            </label>
            {requestType === 'TOPUP_REQUEST' && wallets.length > 0 ? (
              <select
                value={targetAddress}
                onChange={(e) => setTargetAddress(e.target.value)}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
              >
                {wallets.map((w) => (
                  <option key={w.address} value={w.address}>
                    {w.label} - {w.address} (${Number(w.balanceUSDT || 0).toFixed(2)} USDT)
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="Enter TRON TRC-20 address (starts with T...)"
                value={targetAddress}
                onChange={(e) => setTargetAddress(e.target.value.trim())}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-gray-600 focus:outline-none focus:border-cyan-400"
              />
            )}
          </div>

          <div>
            <label className="block text-gray-300 font-medium mb-1.5">Requested Amount (USDT)</label>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              placeholder="e.g. 1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-base font-bold placeholder-gray-600 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex items-center gap-2 mt-2">
              {[100, 500, 1000, 2500, 5000].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(String(p))}
                  className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-[11px] font-mono"
                >
                  ${p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-gray-300 font-medium mb-1.5">Reason / Note for Admin (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Need USDT for settlement or withdrawal batch #1"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-white text-gray-950 hover:bg-gray-200 font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting Request...' : 'Submit Request to Admin'}</span>
          </button>
        </form>
      </div>

      {/* My Requests History */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">My USDT Requests</h3>
          <button
            onClick={loadRequests}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-xs text-gray-300 hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin text-cyan-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 font-semibold">
                <th className="pb-3">Type</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Target Address</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Date</th>
                <th className="pb-3 text-right">TXID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-900 text-gray-300">
              {loadingList ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-gray-500">Loading requests...</td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-gray-500">
                    No requests submitted yet. Submit a request above to get USDT from Admin.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r._id} className="hover:bg-gray-900/40">
                    <td className="py-3 font-semibold text-white">
                      {r.requestType === 'TOPUP_REQUEST' ? 'Fund Top-Up' : 'Withdrawal'}
                    </td>
                    <td className="py-3 font-bold text-cyan-400">${Number(r.amount).toLocaleString()} USDT</td>
                    <td className="py-3 font-mono text-[11px] text-gray-400">
                      {r.targetAddress.substring(0, 8)}...{r.targetAddress.substring(r.targetAddress.length - 6)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                          r.status === 'APPROVED'
                            ? 'text-emerald-400'
                            : r.status === 'PENDING'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {r.status === 'APPROVED' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : r.status === 'PENDING' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{r.status}</span>
                      </span>
                      {r.status === 'REJECTED' && r.rejectionReason && (
                        <div className="text-[10px] text-rose-300/80">{r.rejectionReason}</div>
                      )}
                    </td>
                    <td className="py-3 text-[11px] text-gray-400">
                      {r.createdAt ? new Date(r.createdAt).toLocaleString() : '-'}
                    </td>
                    <td className="py-3 text-right">
                      {r.txHash ? (
                        <a
                          href={r.explorerUrl || `${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/transaction/${r.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                        >
                          <span>{r.txHash.substring(0, 8)}...</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-gray-600">Awaiting Admin</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
