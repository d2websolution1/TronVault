import React, { useState, useEffect } from 'react';
import {
  Zap,
  Flame,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Terminal,
  Play,
  Layers,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  simulateDeposit,
  simulateWithdrawal,
  simulateFaucet,
  simulateBatch
} from '../services/api';

export default function SimulatorView({
  wallets,
  onRefreshAll
}) {
  const [targetWallet, setTargetWallet] = useState(wallets[0]?.address || '');

  useEffect(() => {
    if (!targetWallet && wallets.length > 0) {
      setTargetWallet(wallets[0].address);
    }
  }, [wallets, targetWallet]);
  const [depositAmount, setDepositAmount] = useState('1000');
  const [withdrawalAmount, setWithdrawalAmount] = useState('500');
  const [withdrawalRecipient, setWithdrawalRecipient] = useState('TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6');
  const [batchCount, setBatchCount] = useState(5);

  const [loadingAction, setLoadingAction] = useState(null);
  const [logs, setLogs] = useState([
    {
      time: new Date().toLocaleTimeString(),
      type: 'info',
      msg: 'TRON Testnet Simulator initialized. Ready for transactions.'
    }
  ]);

  const addLog = (msg, type = 'info') => {
    setLogs((prev) => [
      { time: new Date().toLocaleTimeString(), type, msg },
      ...prev.slice(0, 30)
    ]);
  };

  const handleDeposit = async () => {
    if (!targetWallet) return alert('Select target wallet');
    setLoadingAction('deposit');
    try {
      const res = await simulateDeposit({
        targetAddress: targetWallet,
        amount: Number(depositAmount)
      });
      addLog(`[DEPOSIT CONFIRMED] +${depositAmount} USDT &rarr; ${targetWallet.substring(0, 8)}... (Tx: ${res.data.txHash.substring(0, 10)}...)`, 'success');
      onRefreshAll();
    } catch (err) {
      addLog(`[DEPOSIT ERROR] ${err.message}`, 'error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleWithdrawal = async () => {
    if (!targetWallet) return alert('Select source wallet');
    setLoadingAction('withdrawal');
    try {
      const res = await simulateWithdrawal({
        sourceAddress: targetWallet,
        recipientAddress: withdrawalRecipient,
        amount: Number(withdrawalAmount)
      });
      addLog(`[WITHDRAWAL CONFIRMED] -${withdrawalAmount} USDT to ${withdrawalRecipient.substring(0, 8)}...`, 'success');
      onRefreshAll();
    } catch (err) {
      addLog(`[WITHDRAWAL ERROR] ${err.response?.data?.message || err.message}`, 'error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleFaucet = async () => {
    if (!targetWallet) return alert('Select wallet for faucet');
    setLoadingAction('faucet');
    try {
      const res = await simulateFaucet({
        targetAddress: targetWallet,
        amountUSDT: 5000,
        amountTRX: 200
      });
      addLog(`[FAUCET GRANT] +5,000 USDT & +200 TRX credited to ${targetWallet.substring(0, 8)}...`, 'success');
      onRefreshAll();
    } catch (err) {
      addLog(`[FAUCET ERROR] ${err.message}`, 'error');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleBatch = async () => {
    setLoadingAction('batch');
    try {
      const res = await simulateBatch({ count: batchCount });
      addLog(`[BATCH STRESS TEST] Generated ${res.data.length} simulated TRC20 transactions!`, 'success');
      onRefreshAll();
    } catch (err) {
      addLog(`[BATCH ERROR] ${err.message}`, 'error');
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-gray-900 via-gray-900 to-amber-950/30 border border-gray-800">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Zero-Gas Environment
          </span>
        </div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2 mt-1">
          <Zap className="w-5 h-5 text-amber-400" />
          <span>TRON TRC-20 Testnet Simulator</span>
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Simulate incoming deposits, outgoing withdrawals, gas consumption, and high-volume burst transactions without spending real TRX.
        </p>
      </div>

      {/* Target Wallet Selector */}
      <div className="p-4 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <label className="text-gray-300 font-semibold shrink-0">Active Simulator Target Wallet:</label>
        <select
          value={targetWallet}
          onChange={(e) => setTargetWallet(e.target.value)}
          className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
        >
          {wallets.map((w) => (
            <option key={w.address} value={w.address}>
              {w.label} - {w.address.substring(0, 10)}... (Balance: ${w.balanceUSDT} USDT / {w.balanceTRX} TRX)
            </option>
          ))}
        </select>
      </div>

      {/* 4 Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Simulate Deposit */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                <ArrowDownLeft className="w-4 h-4" />
                <span>Simulate Customer Deposit</span>
              </span>
              <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/20">
                + USDT
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-3">
              Mocks an external user sending TRC20 USDT to your selected deposit address.
            </p>

            <div className="space-y-2">
              <label className="block text-[11px] text-gray-400 font-medium">Deposit Amount (USDT)</label>
              <div className="flex items-center gap-2">
                {[500, 1000, 2500, 10000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setDepositAmount(amt.toString())}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                      depositAmount === amt.toString()
                        ? 'bg-cyan-500 text-gray-950 font-bold'
                        : 'bg-gray-800 text-gray-300 hover:text-white'
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleDeposit}
            disabled={loadingAction === 'deposit'}
            className="mt-5 w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loadingAction === 'deposit' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Trigger +${depositAmount} USDT Deposit</span>
          </button>
        </div>

        {/* Card 2: Simulate Withdrawal */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4" />
                <span>Simulate Outgoing Withdrawal</span>
              </span>
              <span className="text-[10px] bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20">
                - USDT
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-3">
              Deducts USDT from selected wallet and simulates broadcasting to external recipient.
            </p>

            <div className="space-y-2">
              <label className="block text-[11px] text-gray-400 font-medium">Withdrawal Amount (USDT)</label>
              <div className="flex items-center gap-2">
                {[200, 500, 1500, 5000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setWithdrawalAmount(amt.toString())}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                      withdrawalAmount === amt.toString()
                        ? 'bg-rose-500 text-white font-bold'
                        : 'bg-gray-800 text-gray-300 hover:text-white'
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleWithdrawal}
            disabled={loadingAction === 'withdrawal'}
            className="mt-5 w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loadingAction === 'withdrawal' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Trigger -${withdrawalAmount} USDT Withdrawal</span>
          </button>
        </div>

        {/* Card 3: Testnet Faucet */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-emerald-400" />
                <span>Instant Testnet Faucet</span>
              </span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Faucet
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-2">
              Instantly grants testnet liquidity for integration testing.
            </p>
            <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800 text-[11px] text-gray-300 space-y-1">
              <div>&bull; +5,000.00 Testnet TRC-20 USDT</div>
              <div>&bull; +200.00 Native TRX for Gas Energy</div>
            </div>
          </div>

          <button
            onClick={handleFaucet}
            disabled={loadingAction === 'faucet'}
            className="mt-5 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loadingAction === 'faucet' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            <span>Claim Faucet Top-up</span>
          </button>
        </div>

        {/* Card 4: Batch Stress Test */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Batch Burst Stress Test</span>
              </span>
              <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20">
                Stress Run
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-2">
              Simulates a burst of 5-10 transactions to test ledger throughput, charts, and table pagination.
            </p>
            <div className="flex items-center gap-2 mt-2">
              {[3, 5, 10].map((c) => (
                <button
                  key={c}
                  onClick={() => setBatchCount(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono ${
                    batchCount === c ? 'bg-amber-500 text-gray-950 font-bold' : 'bg-gray-800 text-gray-300'
                  }`}
                >
                  {c} Txs
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleBatch}
            disabled={loadingAction === 'batch'}
            className="mt-5 w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-gray-950 font-bold text-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loadingAction === 'batch' ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Execute Batch of {batchCount} Txs</span>
          </button>
        </div>
      </div>

      {/* Simulator Terminal Log Feed */}
      <div className="p-5 rounded-2xl bg-gray-950 border border-gray-800 font-mono text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-3">
          <div className="flex items-center gap-2 text-gray-400">
            <Terminal className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-white">Simulator Event Activity Log</span>
          </div>
          <button
            onClick={() => setLogs([])}
            className="text-[11px] text-gray-500 hover:text-gray-300"
          >
            Clear Log
          </button>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {logs.map((log, i) => (
            <div
              key={i}
              className={`text-[11px] flex items-start gap-2 ${
                log.type === 'success'
                  ? 'text-emerald-400'
                  : log.type === 'error'
                  ? 'text-rose-400'
                  : 'text-gray-400'
              }`}
            >
              <span className="text-gray-600 shrink-0">[{log.time}]</span>
              <span>{log.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
