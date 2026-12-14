import React, { useState } from 'react';
import {
  Wallet,
  Plus,
  ArrowDownToLine,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  Trash2,
  Key,
  Shield,
  Coins,
  Flame,
  Search,
  X,
  PlusCircle
} from 'lucide-react';

export default function WalletManagerView({
  currentUser,
  wallets,
  onGenerateWallet,
  onImportWallet,
  onSyncWallet,
  onSyncAll,
  onDeleteWallet,
  onOpenAddFunds,
  isSyncing,
  systemInfo
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(null);
  const [newWalletResult, setNewWalletResult] = useState(null);
  const [copiedAddress, setCopiedAddress] = useState(null);

  // Form states
  const [generateForm, setGenerateForm] = useState({ label: '', type: 'DEPOSIT', notes: '' });
  const [importForm, setImportForm] = useState({ address: '', label: '', type: 'USER_MANAGED', notes: '' });
  const [formLoading, setFormLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(key);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setErrorMsg('');
    try {
      const res = await onGenerateWallet(generateForm);
      setNewWalletResult(res.data);
      setGenerateForm({ label: '', type: 'DEPOSIT', notes: '' });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to generate TRON wallet');
    } finally {
      setFormLoading(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setErrorMsg('');
    try {
      await onImportWallet(importForm);
      setShowImportModal(false);
      setImportForm({ address: '', label: '', type: 'USER_MANAGED', notes: '' });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to import wallet');
    } finally {
      setFormLoading(false);
    }
  };

  const filteredWallets = wallets.filter(
    (w) =>
      w.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gray-900/60 border border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-red-500" />
            <span>Multi-Wallet TRC-20 Management</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Manage deposit gateways, operational hot wallets, and custody addresses with live balance tracking.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isAdmin && onOpenAddFunds && (
            <button
              onClick={onOpenAddFunds}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Funds</span>
            </button>
          )}
          <button
            onClick={onSyncAll}
            disabled={isSyncing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold border border-gray-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-red-400' : ''}`} />
            <span>Sync All</span>
          </button>
          <button
            onClick={() => {
              setShowImportModal(true);
              setErrorMsg('');
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold border border-gray-700 transition-all"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>Import Wallet</span>
          </button>
          <button
            onClick={() => {
              setShowGenerateModal(true);
              setNewWalletResult(null);
              setErrorMsg('');
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Generate TRC20 Address</span>
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search by TRON address (T...), label, or wallet type..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-900/60 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
        />
      </div>

      {/* Wallets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredWallets.map((wallet) => (
          <div
            key={wallet.address}
            className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all flex flex-col justify-between"
          >
            <div>
              {/* Header: Label & Type */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">{wallet.label}</h3>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      wallet.type === 'HOT_WALLET'
                        ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                        : wallet.type === 'TREASURY'
                        ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                        : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    }`}
                  >
                    {wallet.type}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setShowQrModal(wallet)}
                    title="View QR Code"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteWallet(wallet.address)}
                    title="Remove from Dashboard"
                    className="p-1.5 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Address display with copy */}
              <div className="p-2.5 rounded-xl bg-gray-950/80 border border-gray-800/80 mb-4">
                <div className="text-[10px] text-gray-500 uppercase font-semibold mb-1 flex items-center justify-between">
                  <span>TRON TRC20 Address</span>
                  <button
                    onClick={() => copyToClipboard(wallet.address, wallet.address)}
                    className="text-gray-400 hover:text-white flex items-center gap-1"
                  >
                    {copiedAddress === wallet.address ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Copied
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Copy className="w-3 h-3" /> Copy
                      </span>
                    )}
                  </button>
                </div>
                <div className="font-mono text-xs text-gray-300 break-all select-all">
                  {wallet.address}
                </div>
              </div>

              {/* Balances */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="p-3 rounded-xl bg-gray-950/40 border border-gray-800/60">
                  <div className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-emerald-400" />
                    <span>USDT Balance</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-white">
                    ${Number(wallet.balanceUSDT || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-gray-950/40 border border-gray-800/60">
                  <div className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Flame className="w-3 h-3 text-red-400" />
                    <span>TRX Gas</span>
                  </div>
                  <div className="mt-1 text-base font-bold text-gray-300">
                    {Number(wallet.balanceTRX || 0).toFixed(2)} <span className="text-xs text-red-400">TRX</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between text-xs">
              <button
                onClick={() => onSyncWallet(wallet.address)}
                className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync Balance</span>
              </button>

              <a
                href={`${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/address/${wallet.address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors"
              >
                <span>TronScan</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Generate New Wallet */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowGenerateModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <Key className="w-5 h-5 text-red-500" />
              <span>Generate New TRON TRC-20 Wallet</span>
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Generates a cryptographically secure TRON address and private key via TronWeb.
            </p>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            {!newWalletResult ? (
              <form onSubmit={handleGenerate} className="space-y-4 text-xs">
                <div>
                  <label className="block text-gray-300 font-medium mb-1.5">Wallet Label / Purpose</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deposit Wallet #4 or VIP Customer Vault"
                    value={generateForm.label}
                    onChange={(e) => setGenerateForm({ ...generateForm, label: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1.5">Wallet Category</label>
                  <select
                    value={generateForm.type}
                    onChange={(e) => setGenerateForm({ ...generateForm, type: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="DEPOSIT">Deposit Gateway</option>
                    <option value="USER_MANAGED">Personal TRC-20 Wallet</option>
                    {isAdmin && <option value="HOT_WALLET">Hot Operational Wallet</option>}
                    {isAdmin && <option value="TREASURY">Treasury Vault</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1.5">Internal Notes (Optional)</label>
                  <textarea
                    rows="2"
                    placeholder="Reference notes..."
                    value={generateForm.notes}
                    onChange={(e) => setGenerateForm({ ...generateForm, notes: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={formLoading}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition-all disabled:opacity-50"
                >
                  {formLoading ? 'Generating Keypair...' : 'Generate TRC20 Wallet'}
                </button>
              </form>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  Wallet successfully generated and saved!
                </div>

                <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
                  <div className="text-[10px] text-gray-500 font-semibold mb-1">TRON Address (TRC-20)</div>
                  <div className="font-mono text-gray-200 break-all select-all">{newWalletResult.address}</div>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="text-[10px] text-amber-400 font-bold mb-1 flex items-center gap-1">
                    <Key className="w-3.5 h-3.5" />
                    <span>PRIVATE KEY (Back this up safely!)</span>
                  </div>
                  <div className="font-mono text-amber-300 break-all select-all bg-gray-950 p-2 rounded border border-amber-500/30">
                    {newWalletResult.privateKey}
                  </div>
                  <p className="text-[10px] text-amber-300/80 mt-1.5">
                    Antigravity never exposes this key again. Keep it offline in secure cold storage.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowGenerateModal(false);
                    setNewWalletResult(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-semibold"
                >
                  Done & Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Import Existing Wallet */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setShowImportModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <ArrowDownToLine className="w-5 h-5 text-red-500" />
              <span>Import Existing TRON Address</span>
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Enter any TRON base58 address to track its TRX and TRC20 USDT deposits.
            </p>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleImport} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1.5">TRON Address (Starts with 'T')</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6"
                  value={importForm.address}
                  onChange={(e) => setImportForm({ ...importForm, address: e.target.value.trim() })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-500 font-mono focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Wallet Label</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kraken Custody or TronLink Main"
                  value={importForm.label}
                  onChange={(e) => setImportForm({ ...importForm, label: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Type</label>
                <select
                  value={importForm.type}
                  onChange={(e) => setImportForm({ ...importForm, type: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-red-500"
                >
                  <option value="USER_MANAGED">User / Partner Managed</option>
                  <option value="DEPOSIT">Deposit Gateway</option>
                  {isAdmin && <option value="HOT_WALLET">Hot Wallet</option>}
                  {isAdmin && <option value="TREASURY">Treasury</option>}
                </select>
              </div>

              <button
                type="submit"
                disabled={formLoading}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition-all disabled:opacity-50"
              >
                {formLoading ? 'Verifying on TRON Network...' : 'Import & Track Wallet'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: QR Code */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center relative shadow-2xl">
            <button
              onClick={() => setShowQrModal(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-sm font-bold text-white mb-1">{showQrModal.label}</h3>
            <p className="text-[11px] text-gray-400 mb-4">Scan with TronLink / TrustWallet</p>

            {/* QR Code image generated via reliable public QR API */}
            <div className="p-3 bg-white rounded-xl inline-block shadow-lg mb-3">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                  showQrModal.address
                )}`}
                alt="QR Code"
                className="w-44 h-44"
              />
            </div>

            <div className="font-mono text-[11px] text-gray-400 break-all select-all bg-gray-950 p-2 rounded border border-gray-800 mb-3">
              {showQrModal.address}
            </div>

            <button
              onClick={() => copyToClipboard(showQrModal.address, 'modal')}
              className="w-full py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-semibold"
            >
              {copiedAddress === 'modal' ? 'Copied Address!' : 'Copy Address'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
