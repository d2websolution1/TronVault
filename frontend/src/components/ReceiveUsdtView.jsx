import React, { useState, useEffect } from 'react';
import {
  ArrowDownLeft,
  Copy,
  Check,
  RefreshCw,
  Zap,
  ShieldAlert,
  ExternalLink
} from 'lucide-react';
import { syncWalletTransactions } from '../services/api';

export default function ReceiveUsdtView({
  wallets,
  systemInfo,
  onSyncWallet,
  onSimulateDeposit,
  onRefreshAll
}) {
  const [selectedAddress, setSelectedAddress] = useState(wallets[0]?.address || '');
  const [copied, setCopied] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!selectedAddress && wallets.length > 0) {
      setSelectedAddress(wallets[0].address);
    }
  }, [wallets, selectedAddress]);

  const activeWallet = wallets.find((w) => w.address === selectedAddress) || wallets[0];

  const handleCopy = () => {
    if (!activeWallet?.address) return;
    navigator.clipboard.writeText(activeWallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSyncFromChain = async () => {
    if (!activeWallet?.address) return;
    setSyncing(true);
    setStatusMsg('');
    try {
      await onSyncWallet(activeWallet.address);
      const txSync = await syncWalletTransactions(activeWallet.address);
      setStatusMsg(txSync.message || 'Live balance and TRC-20 transfers synced from TronGrid!');
      onRefreshAll();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || err.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleTestDeposit = async () => {
    if (!activeWallet?.address) return;
    setSimLoading(true);
    setStatusMsg('');
    try {
      await onSimulateDeposit(activeWallet.address);
      setStatusMsg('1,000 USDT deposit request sent to Admin for approval!');
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ArrowDownLeft className="w-5 h-5 text-cyan-400" />
          <span>Receive TRC-20 USDT</span>
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Share your TRON address or QR code below to receive USDT on the {systemInfo?.networkName || 'TRON'} network.
        </p>
      </div>

      {!activeWallet ? (
        <div className="p-8 rounded-3xl bg-[#070B12] border border-gray-800 text-center text-xs text-gray-400">
          No wallets found. Go to Multi-Wallet to generate or connect a TRON address first.
        </div>
      ) : (
        <div className="p-6 sm:p-8 rounded-3xl bg-[#070B12] border border-gray-800 space-y-6">
          {/* Wallet selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <label className="text-gray-400 font-semibold">Select Deposit Wallet:</label>
            <select
              value={activeWallet.address}
              onChange={(e) => setSelectedAddress(e.target.value)}
              className="flex-1 bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
            >
              {wallets.map((w) => (
                <option key={w.address} value={w.address}>
                  {w.label} (${Number(w.balanceUSDT || 0).toFixed(2)} USDT)
                </option>
              ))}
            </select>
          </div>

          {/* QR Code & Address Box */}
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-white rounded-2xl shadow-xl">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                  activeWallet.address
                )}`}
                alt="TRON TRC-20 Deposit QR"
                className="w-48 h-48"
              />
            </div>

            <div className="w-full max-w-lg p-4 rounded-2xl bg-[#0D121D] border border-gray-800 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">
                Your TRON TRC-20 Address ({systemInfo?.networkName || 'Nile'})
              </div>
              <div className="font-mono text-sm text-cyan-400 break-all select-all">
                {activeWallet.address}
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-gray-950 hover:bg-gray-200 text-xs font-bold transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Address Copied!' : 'Copy Address'}</span>
                </button>
                <button
                  onClick={handleSyncFromChain}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-700 hover:border-cyan-400 text-white text-xs font-semibold transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-cyan-400' : ''}`} />
                  <span>{syncing ? 'Syncing Chain...' : 'Check Incoming Deposits'}</span>
                </button>
                <button
                  onClick={handleTestDeposit}
                  disabled={simLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-all disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{simLoading ? 'Sending Request...' : 'Request +1,000 USDT'}</span>
                </button>
              </div>
            </div>

            {statusMsg && (
              <div className="text-xs text-emerald-400 font-medium">{statusMsg}</div>
            )}
          </div>

          {/* Warning & Contract Info */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Only send <strong>TRC-20 USDT</strong> on the TRON network to this address. Sending ERC-20 or BEP-20 tokens may result in permanent loss.
              </span>
            </div>
            <a
              href={`${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/address/${activeWallet.address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-amber-300 hover:text-white font-semibold shrink-0"
            >
              <span>TronScan</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
