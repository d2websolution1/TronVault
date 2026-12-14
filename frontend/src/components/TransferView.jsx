import React, { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  Send,
  Wallet,
  ShieldAlert,
  Flame,
  CheckCircle,
  ExternalLink,
  Zap,
  Info,
  Layers,
  Users,
  PlusCircle
} from 'lucide-react';
import { sendUsdtViaTronLink } from '../services/tronlink';
import { transferUsdt, recordExternalTx, simulateWithdrawal, getRegisteredUsers } from '../services/api';

export default function TransferView({
  currentUser,
  wallets,
  systemInfo,
  tronLinkState,
  preselectedRecipient = '',
  onOpenAddFunds,
  onRefreshAll
}) {
  const isAdmin = currentUser?.role === 'admin';
  const adminPreferredWallet =
    wallets.find((w) => w.type === 'TREASURY' || w.type === 'HOT_WALLET')?.address ||
    (isAdmin ? 'ADMIN_DIRECT_PAYOUT' : wallets[0]?.address || '');

  const [transferMode, setTransferMode] = useState(isAdmin ? 'simulation' : 'tronlink'); // 'tronlink' | 'hotwallet' | 'simulation'
  const [recipient, setRecipient] = useState(preselectedRecipient);
  const [amount, setAmount] = useState('');
  const [selectedWallet, setSelectedWallet] = useState(adminPreferredWallet);
  const [privateKey, setPrivateKey] = useState('');
  const [note, setNote] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState([]);

  useEffect(() => {
    if (preselectedRecipient) {
      setRecipient(preselectedRecipient);
    }
  }, [preselectedRecipient]);

  useEffect(() => {
    if (!selectedWallet && wallets.length > 0) {
      setSelectedWallet(wallets[0].address);
    }
  }, [wallets, selectedWallet]);

  useEffect(() => {
    if (isAdmin) {
      getRegisteredUsers()
        .then((res) => setRegisteredUsers((res.data || []).filter((u) => u.walletAddress)))
        .catch(() => {});
    }
  }, [isAdmin]);

  const [loading, setLoading] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Validate TRON address
  const isValidAddress = recipient.startsWith('T') && recipient.length === 34;

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessResult(null);

    if (!recipient || !amount || Number(amount) <= 0) {
      setErrorMsg('Please enter a valid recipient address and amount.');
      return;
    }
    if (transferMode === 'tronlink' && !tronLinkState?.connected) {
      setErrorMsg('TronLink is not connected. Connect TronLink from Connect Wallet or top bar first.');
      return;
    }
    setShowConfirmModal(true);
  };

  const executeTransfer = async () => {
    setShowConfirmModal(false);
    setLoading(true);
    setErrorMsg('');
    setSuccessResult(null);

    try {

      if (transferMode === 'tronlink') {
        if (!tronLinkState?.connected) {
          throw new Error('TronLink is not connected. Connect TronLink from top right first.');
        }

        const contractAddr = systemInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj';
        const res = await sendUsdtViaTronLink(recipient, amount, contractAddr);

        // Record in dashboard database
        await recordExternalTx({
          txHash: res.txHash,
          fromAddress: res.fromAddress,
          toAddress: recipient,
          amount: Number(amount),
          type: 'WITHDRAWAL',
          status: 'CONFIRMED',
          note: note || 'Transfer via TronLink Chrome Extension'
        });

        setSuccessResult({
          txHash: res.txHash,
          explorerUrl: `${systemInfo?.explorer || 'https://nile.tronscan.org'}/#/transaction/${res.txHash}`,
          amount,
          recipient,
          mode: 'TronLink Direct'
        });
      } else if (transferMode === 'hotwallet') {
        const res = await transferUsdt({
          fromAddress: selectedWallet,
          fromPrivateKey: privateKey || undefined,
          toAddress: recipient,
          amount: Number(amount),
          note: note || 'Custodial backend transfer'
        });

        setSuccessResult({
          txHash: res.data.txHash,
          explorerUrl: res.data.explorerUrl,
          amount,
          recipient,
          mode: 'Backend Hot Wallet'
        });
      } else {
        // Simulation / Admin Direct Payout transfer
        if (!selectedWallet && !isAdmin) {
          throw new Error('Please select or create a wallet first.');
        }
        const res = await simulateWithdrawal({
          sourceAddress: selectedWallet || 'ADMIN_DIRECT_PAYOUT',
          recipientAddress: recipient,
          amount: Number(amount)
        });

        setSuccessResult({
          txHash: res.data.txHash,
          explorerUrl: res.data.explorerUrl,
          amount,
          recipient,
          mode: 'Testnet Simulator (Zero Cost)'
        });
      }

      // Refresh balances
      onRefreshAll();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message || 'Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <ArrowLeftRight className="w-5 h-5 text-red-500" />
          <span>USDT TRC-20 Transfer Terminal</span>
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Execute genuine TRC-20 token transfers on TRON blockchain via TronLink or server hot wallet.
        </p>
      </div>

      {/* Mode Selection Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          onClick={() => setTransferMode('tronlink')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            transferMode === 'tronlink'
              ? 'bg-red-600/10 border-red-500 text-white shadow-lg shadow-red-600/10'
              : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Mode 1</span>
            <Wallet className={`w-4 h-4 ${transferMode === 'tronlink' ? 'text-red-400' : 'text-gray-500'}`} />
          </div>
          <div className="text-sm font-bold text-white">TronLink Browser Wallet</div>
          <div className="text-[11px] text-gray-400 mt-1">Direct web3 signature popup, client-side non-custodial.</div>
        </button>

        <button
          onClick={() => setTransferMode('hotwallet')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            transferMode === 'hotwallet'
              ? 'bg-red-600/10 border-red-500 text-white shadow-lg shadow-red-600/10'
              : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Mode 2</span>
            <Layers className={`w-4 h-4 ${transferMode === 'hotwallet' ? 'text-red-400' : 'text-gray-500'}`} />
          </div>
          <div className="text-sm font-bold text-white">Backend Hot Wallet</div>
          <div className="text-[11px] text-gray-400 mt-1">Automated custodial transfer signed on backend node.</div>
        </button>

        <button
          onClick={() => setTransferMode('simulation')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            transferMode === 'simulation'
              ? 'bg-red-600/10 border-red-500 text-white shadow-lg shadow-red-600/10'
              : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Mode 3</span>
            <Zap className={`w-4 h-4 ${transferMode === 'simulation' ? 'text-amber-400' : 'text-gray-500'}`} />
          </div>
          <div className="text-sm font-bold text-white">Testnet Simulator</div>
          <div className="text-[11px] text-gray-400 mt-1">Instant simulated transfer without spending TRX gas.</div>
        </button>
      </div>

      {/* Main Transfer Form Card */}
      <div className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800">
        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successResult && (
          <div className="mb-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-400 mb-1">
              <CheckCircle className="w-5 h-5" />
              <span>USDT Transfer Successful ({successResult.mode})!</span>
            </div>
            <div className="text-xs space-y-1 mt-2 font-mono">
              <div>Amount: <strong className="text-white">{successResult.amount} USDT</strong></div>
              <div>Recipient: <span className="text-gray-300">{successResult.recipient}</span></div>
              <div className="break-all">Tx Hash: <span className="text-gray-300">{successResult.txHash}</span></div>
            </div>
            <div className="mt-3">
              <a
                href={successResult.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold transition-colors"
              >
                <span>Track on TronScan Explorer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        <form onSubmit={handleOpenConfirm} className="space-y-4 text-xs">
          {/* Mode-specific source selection */}
          {transferMode === 'tronlink' && (
            <div className="p-3.5 rounded-xl bg-gray-950/80 border border-gray-800">
              <div className="text-gray-400 mb-1">Connected TronLink Address</div>
              {tronLinkState?.connected ? (
                <div className="font-mono text-emerald-400 font-semibold break-all">
                  {tronLinkState.address} ({tronLinkState.balanceTRX} TRX Gas)
                </div>
              ) : (
                <div className="text-amber-400 flex items-center gap-1.5">
                  <Info className="w-4 h-4" />
                  <span>TronLink is not connected. Click "Connect TronLink" in the top bar.</span>
                </div>
              )}
            </div>
          )}

          {transferMode === 'hotwallet' && (
            <div>
              <label className="block text-gray-300 font-medium mb-1.5">Source Hot Wallet</label>
              <select
                value={selectedWallet}
                onChange={(e) => setSelectedWallet(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-red-500"
              >
                {wallets.map((w) => (
                  <option key={w.address} value={w.address}>
                    {w.label} - {w.address.substring(0, 8)}... (${w.balanceUSDT} USDT)
                  </option>
                ))}
              </select>

              <div className="mt-2.5">
                <label className="block text-gray-400 font-medium mb-1">
                  Private Key (Optional if configured in backend .env)
                </label>
                <input
                  type="password"
                  placeholder="Enter private key (64 hex characters)"
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white font-mono placeholder-gray-600 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          {transferMode === 'simulation' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-gray-300 font-medium">
                  {isAdmin ? 'Source Wallet (or Admin Direct Payout)' : 'Source Simulator Wallet'}
                </label>
                {isAdmin && onOpenAddFunds && (
                  <button
                    type="button"
                    onClick={onOpenAddFunds}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:text-emerald-300"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Add Funds to Admin Wallet</span>
                  </button>
                )}
              </div>
              <select
                value={selectedWallet}
                onChange={(e) => setSelectedWallet(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-red-500"
              >
                {isAdmin && <option value="ADMIN_DIRECT_PAYOUT">Admin Platform Treasury (Direct User Credit)</option>}
                {wallets.map((w) => (
                  <option key={w.address} value={w.address}>
                    {w.label} (${w.balanceUSDT} USDT Available)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Admin Quick Select Registered User */}
          {isAdmin && registeredUsers.length > 0 && (
            <div className="p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/20">
              <label className="flex items-center gap-1.5 text-blue-300 font-semibold mb-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>Direct Transfer to Registered User (Optional Quick Select)</span>
              </label>
              <select
                value={registeredUsers.some((u) => u.walletAddress === recipient) ? recipient : ''}
                onChange={(e) => {
                  if (e.target.value) setRecipient(e.target.value);
                }}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Select a registered user to auto-fill their wallet --</option>
                {registeredUsers.map((u) => (
                  <option key={u._id} value={u.walletAddress}>
                    {u.name} ({u.email}) — {u.walletAddress.substring(0, 10)}... (${u.totalUSDT} USDT)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Recipient Address */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-gray-300 font-medium">Destination TRON Address (TRC-20)</label>
              {recipient && (
                <span className={`text-[10px] ${isValidAddress ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {isValidAddress ? 'Valid Base58 TRON Address' : 'Address must start with T (34 chars)'}
                </span>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="e.g. TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value.trim())}
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder-gray-600 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Amount in USDT */}
          <div>
            <label className="block text-gray-300 font-medium mb-1.5">USDT Amount</label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0.000001"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-3.5 pr-16 py-2.5 text-white text-base font-bold placeholder-gray-600 focus:outline-none focus:border-red-500"
              />
              <span className="absolute right-3.5 top-3 text-xs font-bold text-emerald-400">
                USDT
              </span>
            </div>

            {/* Quick preset chips */}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-gray-500 text-[11px]">Quick:</span>
              {[25, 100, 500, 1000, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset.toString())}
                  className="px-2 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 text-[10px] font-mono transition-colors"
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* Memo / Note */}
          <div>
            <label className="block text-gray-300 font-medium mb-1.5">Transaction Note / Memo (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Withdrawal #8492"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Gas & Fee Estimation */}
          <div className="p-3.5 rounded-xl bg-gray-950/60 border border-gray-800/80 flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-red-500" />
              <span>Estimated Energy Fee:</span>
            </div>
            <div className="font-mono text-gray-300">
              ~13.7 TRX <span className="text-[10px] text-gray-500">($1.50)</span>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs shadow-lg shadow-red-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>
              {loading
                ? 'Broadcasting to TRON...'
                : 'Review & Confirm Transfer'}
            </span>
          </button>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Confirm TRC-20 USDT Transfer</h3>
            <p className="text-gray-400">
              Review recipient address, amount, and estimated network fee before broadcasting.
            </p>

            <div className="space-y-2.5 p-4 rounded-xl bg-gray-950 border border-gray-800 font-mono">
              <div className="flex justify-between">
                <span className="text-gray-500 font-sans">Mode</span>
                <span className="text-white font-sans font-semibold uppercase">{transferMode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-sans">From</span>
                <span className="text-gray-300">
                  {transferMode === 'tronlink'
                    ? tronLinkState?.address?.substring(0, 12) + '...'
                    : (selectedWallet || 'Hot Wallet').substring(0, 12) + '...'}
                </span>
              </div>
              <div>
                <div className="text-gray-500 font-sans">Recipient</div>
                <div className="text-cyan-400 break-all">{recipient}</div>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-800">
                <span className="text-gray-500 font-sans">Amount</span>
                <span className="text-emerald-400 font-bold text-sm">{amount} USDT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-sans">Network Fee</span>
                <span className="text-amber-400">
                  {transferMode === 'simulation' ? '0 TRX (Simulated)' : '~13.7 TRX (Energy)'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeTransfer}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold"
              >
                Confirm &amp; Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
