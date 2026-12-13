import React, { useState, useEffect, useCallback } from 'react';
import {
  HandCoins,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  ExternalLink,
  Send,
  X
} from 'lucide-react';
import {
  getFundRequests,
  approveFundRequest,
  rejectFundRequest
} from '../services/api';
import { sendUsdtViaTronLink } from '../services/tronlink';

export default function AdminRequestsView({
  systemInfo,
  tronLinkState,
  onRefreshAll
}) {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [actionReq, setActionReq] = useState(null);
  const [transferMode, setTransferMode] = useState('platform'); // 'platform' | 'hotwallet' | 'tronlink'
  const [privateKey, setPrivateKey] = useState('');
  const [processing, setProcessing] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFundRequests(statusFilter);
      setRequests(res.data || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!actionReq) return;
    setProcessing(true);
    setMsg({ type: '', text: '' });

    try {
      let payload = { mode: transferMode };

      if (transferMode === 'tronlink') {
        if (!tronLinkState?.connected) {
          throw new Error('Connect TronLink from the top bar first.');
        }
        const contractAddr = systemInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj';
        const tlRes = await sendUsdtViaTronLink(actionReq.targetAddress, actionReq.amount, contractAddr);
        payload = {
          mode: 'tronlink',
          txHash: tlRes.txHash,
          fromAddress: tlRes.fromAddress
        };
      } else if (transferMode === 'hotwallet') {
        payload = {
          mode: 'hotwallet',
          fromPrivateKey: privateKey || undefined
        };
      }

      const res = await approveFundRequest(actionReq._id, payload);
      setMsg({ type: 'success', text: res.message || 'Approved and transferred!' });
      setActionReq(null);
      setPrivateKey('');
      await loadRequests();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message || 'Approval failed' });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (reqItem) => {
    const reason = window.prompt(`Reason for rejecting ${reqItem.userEmail}'s ${reqItem.amount} USDT request:`, 'Declined by administrator');
    if (reason === null) return;
    setProcessing(true);
    setMsg({ type: '', text: '' });
    try {
      await rejectFundRequest(reqItem._id, { reason });
      setMsg({ type: 'success', text: `Rejected request from ${reqItem.userEmail}.` });
      await loadRequests();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setProcessing(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <HandCoins className="w-5 h-5 text-emerald-400" />
            <span>User Fund &amp; Payout Requests</span>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                {pendingCount} Pending
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Review user USDT requests and approve to transfer funds directly to their TRON wallet.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                  statusFilter === s ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            onClick={loadRequests}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {msg.text && (
        <div
          className={`p-4 rounded-xl border text-xs ${
            msg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="pb-3">User</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Destination Wallet</th>
                <th className="pb-3">Note</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">Loading requests...</td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">
                    No fund requests found for this filter.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-800/30">
                    <td className="py-3.5">
                      <div className="font-semibold text-white">{r.userName}</div>
                      <div className="text-[11px] text-slate-400">{r.userEmail}</div>
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-300 border border-blue-500/20">
                        {r.requestType === 'TOPUP_REQUEST' ? 'TOP-UP' : 'WITHDRAWAL'}
                      </span>
                    </td>
                    <td className="py-3.5 font-bold text-emerald-400 text-sm">
                      ${Number(r.amount).toLocaleString()} USDT
                    </td>
                    <td className="py-3.5 font-mono text-[11px] text-slate-300" title={r.targetAddress}>
                      {r.targetAddress.substring(0, 8)}...{r.targetAddress.substring(r.targetAddress.length - 6)}
                    </td>
                    <td className="py-3.5 text-slate-400 max-w-xs truncate">{r.note || '-'}</td>
                    <td className="py-3.5">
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
                    </td>
                    <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                      {r.status === 'PENDING' ? (
                        <>
                          <button
                            onClick={() => {
                              setActionReq(r);
                              setTransferMode('platform');
                              setMsg({ type: '', text: '' });
                            }}
                            disabled={processing}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
                          >
                            Approve &amp; Transfer
                          </button>
                          <button
                            onClick={() => handleReject(r)}
                            disabled={processing}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold"
                          >
                            Reject
                          </button>
                        </>
                      ) : r.txHash ? (
                        <a
                          href={r.explorerUrl || `${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/transaction/${r.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-semibold"
                        >
                          <span>TronScan</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-500 text-[11px]">{r.rejectionReason || 'Closed'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approve & Transfer Modal */}
      {actionReq && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#131B2E] border border-slate-700 rounded-2xl p-6 shadow-2xl relative text-xs space-y-4">
            <button
              onClick={() => setActionReq(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-400" />
              <span>Approve &amp; Transfer USDT</span>
            </h3>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">User:</span>
                <span className="text-white font-sans font-semibold">{actionReq.userName} ({actionReq.userEmail})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">Amount:</span>
                <span className="text-emerald-400 font-bold text-sm">${actionReq.amount} USDT</span>
              </div>
              <div>
                <div className="text-slate-400 font-sans">Destination Address:</div>
                <div className="text-cyan-400 break-all">{actionReq.targetAddress}</div>
              </div>
            </div>

            <form onSubmit={handleApprove} className="space-y-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Transfer Execution Method</label>
                <select
                  value={transferMode}
                  onChange={(e) => setTransferMode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="platform">Platform Direct Credit / Testnet Transfer (Instant)</option>
                  <option value="hotwallet">Backend Hot Wallet (Real On-Chain TronWeb)</option>
                  <option value="tronlink">Admin TronLink Browser Wallet (Real On-Chain)</option>
                </select>
              </div>

              {transferMode === 'hotwallet' && (
                <div>
                  <label className="block text-slate-400 mb-1">
                    Hot Wallet Private Key (Optional if set in env)
                  </label>
                  <input
                    type="password"
                    placeholder="64-char TRON private key"
                    value={privateKey}
                    onChange={(e) => setPrivateKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActionReq(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                >
                  {processing ? 'Transferring...' : `Send ${actionReq.amount} USDT`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
