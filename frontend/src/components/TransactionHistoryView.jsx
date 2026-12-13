import React, { useState } from 'react';
import {
  History,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  FileText
} from 'lucide-react';

import { getTransactionByHash } from '../services/api';

export default function TransactionHistoryView({
  transactions,
  systemInfo,
  onRefresh
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTx, setSelectedTx] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const handleTxidLookup = async () => {
    const q = searchTerm.trim();
    if (!q) return;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await getTransactionByHash(q);
      if (res?.data) {
        setSelectedTx(res.data);
      }
    } catch (err) {
      setLookupError(err.response?.data?.message || 'Transaction not found locally or on TronGrid');
    } finally {
      setLookupLoading(false);
    }
  };

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filtered = transactions.filter((tx) => {
    const matchesSearch =
      tx.txHash?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.fromAddress?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.toAddress?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === 'ALL' || tx.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || tx.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-red-500" />
            <span>TRON Transaction Audit & History</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Complete cryptographic audit trail of all TRC-20 USDT deposits, withdrawals, and smart contract calls.
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold border border-gray-700 transition-colors"
        >
          Refresh Feed
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-3 text-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search by TXID (hash) or TRON address..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setLookupError('');
                }}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
              />
            </div>
            {searchTerm.trim().length >= 32 && (
              <button
                onClick={handleTxidLookup}
                disabled={lookupLoading}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shrink-0 disabled:opacity-50"
              >
                {lookupLoading ? 'Checking Chain...' : 'Lookup TXID'}
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-gray-500 text-[11px] font-medium flex items-center gap-1">
              <Filter className="w-3 h-3" /> Type:
            </span>
            {['ALL', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER'].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  typeFilter === t
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Status Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-gray-500 text-[11px] font-medium">Status:</span>
            {['ALL', 'CONFIRMED', 'PENDING', 'FAILED'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-gray-700 text-white'
                    : 'bg-gray-800/60 text-gray-400 hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        {lookupError && (
          <div className="text-[11px] text-rose-400">{lookupError}</div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 font-semibold">
                <th className="pb-3">Type</th>
                <th className="pb-3">Tx Hash</th>
                <th className="pb-3">Amount (USDT)</th>
                <th className="pb-3">From &rarr; To</th>
                <th className="pb-3">Block / Fee</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Timestamp</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-gray-500">
                    No transactions match your query.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx._id || tx.txHash}
                    className="hover:bg-gray-800/30 transition-colors cursor-pointer"
                    onClick={() => setSelectedTx(tx)}
                  >
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          tx.type === 'DEPOSIT'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : tx.type === 'WITHDRAWAL'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}
                      >
                        {tx.type === 'DEPOSIT' ? (
                          <ArrowDownLeft className="w-3 h-3" />
                        ) : tx.type === 'WITHDRAWAL' ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowLeftRight className="w-3 h-3" />
                        )}
                        <span>{tx.type}</span>
                      </span>
                    </td>

                    <td className="py-3 font-mono text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <span>
                          {tx.txHash
                            ? `${tx.txHash.substring(0, 8)}...${tx.txHash.substring(tx.txHash.length - 6)}`
                            : '-'}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(tx.txHash, tx.txHash);
                          }}
                          className="text-gray-500 hover:text-white"
                        >
                          {copiedKey === tx.txHash ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3">
                      <span className="font-bold text-white text-sm">
                        ${Number(tx.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-[10px] text-emerald-400 ml-1 font-semibold">USDT</span>
                    </td>

                    <td className="py-3 font-mono text-[11px] text-gray-400">
                      <div className="flex items-center gap-1">
                        <span title={tx.fromAddress}>
                          {tx.fromAddress ? `${tx.fromAddress.substring(0, 6)}...` : '-'}
                        </span>
                        <span className="text-gray-600">&rarr;</span>
                        <span title={tx.toAddress}>
                          {tx.toAddress ? `${tx.toAddress.substring(0, 6)}...` : '-'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 text-[11px] font-mono text-gray-400">
                      <div>{tx.blockNumber ? `#${tx.blockNumber}` : '-'}</div>
                      <div className="text-[10px] text-gray-500">{tx.feeTRX ? `${tx.feeTRX} TRX` : '0 TRX'}</div>
                    </td>

                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                          tx.status === 'CONFIRMED'
                            ? 'text-emerald-400'
                            : tx.status === 'PENDING'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {tx.status === 'CONFIRMED' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : tx.status === 'PENDING' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{tx.status}</span>
                      </span>
                    </td>

                    <td className="py-3 text-[11px] text-gray-400">
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleTimeString() : '-'}
                    </td>

                    <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={tx.explorerUrl || `${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/transaction/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
                      >
                        <span>TronScan</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Transaction Details */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-2xl relative text-xs">
            <button
              onClick={() => setSelectedTx(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <FileText className="w-5 h-5 text-red-500" />
              <span>Transaction Audit Record</span>
            </h3>
            <p className="text-gray-400 text-[11px] mb-4">
              Detailed payload and on-chain confirmation verification.
            </p>

            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
                <div className="text-[10px] text-gray-500 uppercase font-semibold mb-1">Tx Hash</div>
                <div className="font-mono text-gray-200 break-all select-all flex items-center justify-between">
                  <span>{selectedTx.txHash}</span>
                  <button
                    onClick={() => copyToClipboard(selectedTx.txHash, 'modalTx')}
                    className="text-gray-400 hover:text-white ml-2 shrink-0"
                  >
                    {copiedKey === 'modalTx' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
                  <div className="text-[10px] text-gray-500 mb-1">Amount</div>
                  <div className="text-lg font-bold text-white">${selectedTx.amount} USDT</div>
                </div>
                <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
                  <div className="text-[10px] text-gray-500 mb-1">Status</div>
                  <div className="text-base font-bold text-emerald-400">{selectedTx.status}</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
                <div>
                  <div className="text-[10px] text-gray-500">From Address:</div>
                  <div className="font-mono text-gray-300 break-all">{selectedTx.fromAddress}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500">To Address:</div>
                  <div className="font-mono text-gray-300 break-all">{selectedTx.toAddress}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-gray-400">
                <div className="p-2.5 rounded-lg bg-gray-950 border border-gray-800">
                  <span className="text-[10px] text-gray-500 block">Block Number</span>
                  <span className="font-mono text-white">{selectedTx.blockNumber ? `#${selectedTx.blockNumber}` : 'N/A'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-950 border border-gray-800">
                  <span className="text-[10px] text-gray-500 block">Fee</span>
                  <span className="font-mono text-white">{selectedTx.feeTRX ?? 0} TRX</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <a
                href={selectedTx.explorerUrl || `https://nile.tronscan.org/#/transaction/${selectedTx.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-center flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Verify on TronScan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
