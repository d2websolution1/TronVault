import React from 'react';
import {
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Activity,
  Zap,
  Flame,
  ExternalLink,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle
} from 'lucide-react';

export default function DashboardView({
  currentUser,
  dashboardData,
  onNavigate,
  onQuickSimulateDeposit,
  onQuickFaucet
}) {
  const isAdmin = currentUser?.role === 'admin';
  const metrics = dashboardData?.metrics || {
    totalUsdtBalance: 0,
    totalTrxBalance: 0,
    totalDepositsUsdt: 0,
    totalWithdrawalsUsdt: 0,
    total24hVolumeUsdt: 0,
    totalWallets: 0,
    totalUsers: 0,
    totalTransactions: 0,
    confirmedTxs: 0,
    pendingTxs: 0,
    failedTxs: 0
  };

  const chartData = dashboardData?.chartData || [];
  const recentTxs = dashboardData?.recentTransactions || [];
  const system = dashboardData?.system || {};

  // Find max volume for chart scaling
  const maxDayTotal = Math.max(...chartData.map((d) => d.total || 0), 100);

  const totalVol = (metrics.totalDepositsUsdt || 0) + (metrics.totalWithdrawalsUsdt || 0);
  const depositPercent = totalVol > 0 ? ((metrics.totalDepositsUsdt / totalVol) * 100).toFixed(1) : 50;
  const withdrawalPercent = totalVol > 0 ? ((metrics.totalWithdrawalsUsdt / totalVol) * 100).toFixed(1) : 50;

  return (
    <div className="space-y-6">
      {/* Top Welcome / Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-gray-900 via-gray-900/90 to-red-950/40 border border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              TRC20 USDT Engine Active
            </span>
            <span className="text-xs text-gray-400 font-mono">
              Net: {system.networkName || 'Nile Testnet'}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">
            {isAdmin ? 'TRON Operations & Admin Overview' : `Welcome back, ${currentUser?.name || 'User'}`}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {isAdmin
              ? `Platform-wide custody monitoring across ${metrics.totalUsers || 1} registered accounts and ${metrics.totalWallets} wallets.`
              : 'Manage your TRC-20 USDT wallet, run testnet deposits, and track your transfers.'}
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('transfers')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-600/20 transition-all"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Send USDT</span>
          </button>
          <button
            onClick={() => onNavigate('wallets')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold border border-gray-700 transition-all"
          >
            <Wallet className="w-4 h-4" />
            <span>New Wallet</span>
          </button>
          <button
            onClick={onQuickSimulateDeposit}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Simulate Deposit (+1k)</span>
          </button>
          <button
            onClick={onQuickFaucet}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-all"
          >
            <Flame className="w-4 h-4 text-emerald-400" />
            <span>Faucet (+5k)</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total USDT Balance */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Total USDT Reserve</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tracking-tight">
              ${Number(metrics.totalUsdtBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-semibold text-emerald-400">USDT</span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 flex items-center gap-1">
            <Wallet className="w-3 h-3" />
            <span>Across {metrics.totalWallets} managed wallets</span>
          </div>
        </div>

        {/* Total Confirmed Deposits */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Cumulative Deposits</span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-cyan-400 tracking-tight">
              ${Number(metrics.totalDepositsUsdt).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-semibold text-gray-400">USDT</span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-cyan-400" />
            <span>Verified on TRON network</span>
          </div>
        </div>

        {/* Total Confirmed Withdrawals */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>Cumulative Withdrawals</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-400 tracking-tight">
              ${Number(metrics.totalWithdrawalsUsdt).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-semibold text-gray-400">USDT</span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 flex items-center gap-1">
            <Activity className="w-3 h-3 text-rose-400" />
            <span>24h Vol: ${Number(metrics.total24hVolumeUsdt).toLocaleString()}</span>
          </div>
        </div>

        {/* Native TRX Gas Reserve */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 hover:border-gray-700 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium">
            <span>TRX Gas & Energy Pool</span>
            <div className="p-2 rounded-lg bg-red-500/10 text-red-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tracking-tight">
              {Number(metrics.totalTrxBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-semibold text-red-400">TRX</span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500 flex items-center gap-1">
            <span>{metrics.confirmedTxs} Confirmed / {metrics.totalTransactions} Total Txs</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics & Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Volume Trend Chart */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">7-Day USDT Volume Trend</h3>
                <p className="text-xs text-gray-400">Daily deposits & withdrawals flow</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" />
                  <span className="text-gray-400">Deposits</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  <span className="text-gray-400">Withdrawals</span>
                </div>
              </div>
            </div>

            {/* Custom SVG Bar Chart */}
            <div className="mt-6 h-48 flex items-end justify-between gap-3 px-2 pb-2 border-b border-gray-800">
              {chartData.map((d, idx) => {
                const depHeight = maxDayTotal > 0 ? (d.deposits / maxDayTotal) * 140 : 0;
                const withHeight = maxDayTotal > 0 ? (d.withdrawals / maxDayTotal) * 140 : 0;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                    {/* Tooltip */}
                    <div className="absolute -top-14 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-gray-950 border border-gray-700 text-[10px] rounded-lg p-2 z-20 shadow-xl whitespace-nowrap">
                      <div className="font-bold text-white">{d.day}</div>
                      <div className="text-cyan-400">In: ${d.deposits.toLocaleString()}</div>
                      <div className="text-rose-400">Out: ${d.withdrawals.toLocaleString()}</div>
                    </div>

                    {/* Bars */}
                    <div className="w-full flex items-end justify-center gap-1">
                      <div
                        style={{ height: `${Math.max(depHeight, 4)}px` }}
                        className="w-1/2 max-w-[18px] bg-cyan-400 rounded-t-sm group-hover:brightness-125 transition-all"
                      />
                      <div
                        style={{ height: `${Math.max(withHeight, 4)}px` }}
                        className="w-1/2 max-w-[18px] bg-rose-500 rounded-t-sm group-hover:brightness-125 transition-all"
                      />
                    </div>
                    <span className="text-[10px] text-gray-500 mt-2 font-mono">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-between text-xs text-gray-400">
            <span>TRON Nile & Mainnet TRC20 standard 6-decimal precision</span>
            <button
              onClick={() => onNavigate('transactions')}
              className="text-red-400 hover:text-red-300 font-medium"
            >
              View full ledger &rarr;
            </button>
          </div>
        </div>

        {/* Ratio & Distribution Card */}
        <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Flow Ratio & Audit</h3>
            <p className="text-xs text-gray-400">Deposits vs Withdrawals Balance</p>

            {/* Split Progress Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-cyan-400 font-semibold">{depositPercent}% Deposits</span>
                <span className="text-rose-400 font-semibold">{withdrawalPercent}% Withdrawals</span>
              </div>
              <div className="w-full h-3 rounded-full bg-gray-800 overflow-hidden flex">
                <div style={{ width: `${depositPercent}%` }} className="h-full bg-cyan-400" />
                <div style={{ width: `${withdrawalPercent}%` }} className="h-full bg-rose-500" />
              </div>
            </div>

            {/* Status counts pills */}
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/50 border border-gray-800 text-xs">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmed Transactions</span>
                </div>
                <span className="font-mono font-bold text-white">{metrics.confirmedTxs}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/50 border border-gray-800 text-xs">
                <div className="flex items-center gap-2 text-amber-400">
                  <Clock className="w-4 h-4" />
                  <span>Pending Confirmations</span>
                </div>
                <span className="font-mono font-bold text-white">{metrics.pendingTxs}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-950/50 border border-gray-800 text-xs">
                <div className="flex items-center gap-2 text-rose-400">
                  <XCircle className="w-4 h-4" />
                  <span>Failed or Dropped</span>
                </div>
                <span className="font-mono font-bold text-white">{metrics.failedTxs}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-red-950/20 border border-red-500/20 text-[11px] text-red-300">
            TRC-20 transfers require ~13-28 TRX for gas energy bandwidth unless delegated.
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Recent TRC-20 Transactions</h3>
            <p className="text-xs text-gray-400">Real-time deposit and withdrawal feed</p>
          </div>
          <button
            onClick={() => onNavigate('transactions')}
            className="text-xs text-red-400 hover:text-red-300 font-medium"
          >
            See all ({metrics.totalTransactions}) &rarr;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 font-semibold">
                <th className="pb-3">Type</th>
                <th className="pb-3">Tx Hash</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">From &rarr; To</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Network</th>
                <th className="pb-3 text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300">
              {recentTxs.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-6 text-center text-gray-500">
                    No transactions recorded yet. Use the Simulator or send USDT to see live feeds.
                  </td>
                </tr>
              ) : (
                recentTxs.map((tx) => (
                  <tr key={tx._id || tx.txHash} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          tx.type === 'DEPOSIT'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : tx.type === 'WITHDRAWAL'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-gray-400">
                      {tx.txHash ? `${tx.txHash.substring(0, 10)}...${tx.txHash.substring(tx.txHash.length - 6)}` : '-'}
                    </td>
                    <td className="py-3 font-semibold text-white">
                      {tx.amount} <span className="text-[10px] text-emerald-400">USDT</span>
                    </td>
                    <td className="py-3 font-mono text-[11px] text-gray-400">
                      <span title={tx.fromAddress}>
                        {tx.fromAddress ? `${tx.fromAddress.substring(0, 5)}...` : '-'}
                      </span>
                      <span className="text-gray-600 mx-1">&rarr;</span>
                      <span title={tx.toAddress}>
                        {tx.toAddress ? `${tx.toAddress.substring(0, 5)}...` : '-'}
                      </span>
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          tx.status === 'CONFIRMED'
                            ? 'text-emerald-400'
                            : tx.status === 'PENDING'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-[11px] text-gray-400">
                      {tx.isSimulated ? (
                        <span className="text-amber-400/80">Simulated</span>
                      ) : (
                        <span>{tx.network || 'TRON'}</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={tx.explorerUrl || `https://nile.tronscan.org/#/transaction/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-medium"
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
    </div>
  );
}
