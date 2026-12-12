import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  ExternalLink,
  Plus,
  AlertCircle,
  Shield,
  Coins,
  Flame
} from 'lucide-react';
import { isTronLinkInstalled } from '../services/tronlink';

export default function ConnectWalletView({
  tronLinkState,
  onConnectTronLink,
  onImportWallet,
  wallets,
  systemInfo
}) {
  const [watchAddress, setWatchAddress] = useState('');
  const [watchLabel, setWatchLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const installed = isTronLinkInstalled();
  const alreadySaved = tronLinkState?.connected && wallets.some((w) => w.address === tronLinkState.address);

  const handleLinkTronLinkToAccount = async () => {
    if (!tronLinkState?.address) return;
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      await onImportWallet({
        address: tronLinkState.address,
        label: 'TronLink Browser Wallet',
        type: 'USER_MANAGED',
        notes: 'Linked via TronLink Extension'
      });
      setMsg({ type: 'success', text: 'TronLink address linked to your Multi-Wallet portfolio!' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleConnectWatchAddress = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      await onImportWallet({
        address: watchAddress.trim(),
        label: watchLabel.trim() || 'Connected External Wallet',
        type: 'USER_MANAGED',
        notes: 'Connected manually via Connect Wallet'
      });
      setWatchAddress('');
      setWatchLabel('');
      setMsg({ type: 'success', text: 'TRON wallet address connected and live balance synced!' });
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Wallet className="w-5 h-5 text-cyan-400" />
          <span>Connect TRON Wallet</span>
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Connect your official TronLink Chrome Extension (`tronlink.org`) or link an external TRON TRC-20 address.
        </p>
      </div>

      {msg.text && (
        <div
          className={`p-4 rounded-2xl border text-xs ${
            msg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Official TronLink Browser Extension */}
        <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">TronLink Wallet</h3>
                  <p className="text-[11px] text-gray-400">Official Chrome Extension (TIP-1102)</p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  installed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                }`}
              >
                {installed ? 'Detected' : 'Not Installed'}
              </span>
            </div>

            {tronLinkState?.connected ? (
              <div className="p-4 rounded-2xl bg-[#0D121D] border border-emerald-500/30 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Connected to TronLink</span>
                </div>
                <div className="font-mono text-xs text-white break-all">{tronLinkState.address}</div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-gray-800">
                  <div className="flex items-center gap-1.5 text-gray-300">
                    <Coins className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{tronLinkState.balanceUSDT || '0.00'} USDT</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-300">
                    <Flame className="w-3.5 h-3.5 text-red-400" />
                    <span>{tronLinkState.balanceTRX} TRX</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#0D121D] border border-gray-800 text-xs text-gray-400 space-y-2">
                <p>Connect TronLink to sign TRC-20 USDT transfers directly from your browser without exposing private keys.</p>
                {!installed && (
                  <a
                    href="https://www.tronlink.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold"
                  >
                    <span>Download TronLink from tronlink.org</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <button
              onClick={onConnectTronLink}
              className="w-full py-3 rounded-full bg-white text-gray-950 hover:bg-gray-200 text-xs font-bold transition-all"
            >
              {tronLinkState?.connected ? 'Reconnect / Refresh TronLink' : 'Connect TronLink Extension'}
            </button>

            {tronLinkState?.connected && !alreadySaved && (
              <button
                onClick={handleLinkTronLinkToAccount}
                disabled={loading}
                className="w-full py-2.5 rounded-full border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs font-semibold transition-all disabled:opacity-50"
              >
                Save Address to My Multi-Wallet List
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Connect Watch-Only / External TRON Address */}
        <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Link External TRON Address</span>
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Connect any TrustWallet, Ledger, or mobile TRON address (`T...`) to track live TRX &amp; USDT balances via TronGrid.
            </p>

            <form onSubmit={handleConnectWatchAddress} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1.5">TRON Address (Base58)</label>
                <input
                  type="text"
                  required
                  placeholder="T..."
                  value={watchAddress}
                  onChange={(e) => setWatchAddress(e.target.value)}
                  className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Wallet Nickname</label>
                <input
                  type="text"
                  placeholder="e.g. My Hardware Vault"
                  value={watchLabel}
                  onChange={(e) => setWatchLabel(e.target.value)}
                  className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full border border-gray-700 hover:border-cyan-400 text-white font-bold transition-all disabled:opacity-50"
              >
                {loading ? 'Verifying on TRON...' : 'Connect & Track Address'}
              </button>
            </form>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-gray-900/60 border border-gray-800 flex items-start gap-2 text-[11px] text-gray-400">
            <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>Active Network: {systemInfo?.networkName || 'Nile Testnet'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
