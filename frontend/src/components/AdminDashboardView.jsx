import React from 'react';
import {
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Wallet,
  CheckCircle2,
  ExternalLink,
  Search,
  Send,
  PlusCircle
} from 'lucide-react';

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: 'mtd', label: 'MTD' },
  { key: 'all', label: 'All' }
];

const SparkBars = ({ values = [], barColor = 'bg-white/35' }) => {
  const pts = values.length > 0 ? values : [0, 0, 0, 0, 0, 0];
  const max = Math.max(...pts, 1);
  return (
    <div className="flex items-end gap-1 h-7 mt-3">
      {pts.slice(-12).map((v, i) => (
        <div
          key={i}
          style={{ height: `${v > 0 ? Math.max(18, Math.round((v / max) * 100)) : 8}%` }}
          className={`flex-1 rounded-t-sm ${barColor}`}
        />
      ))}
    </div>
  );
};

export default function AdminDashboardView({
  dashboardData,
  selectedRange,
  onChangeRange,
  onRefresh,
  isRefreshing,
  onNavigate,
  onOpenAddFunds
}) {
  const metrics = dashboardData?.metrics || {
    totalIncomingUsdt: 0,
    totalOutgoingUsdt: 0,
    incomingCount: 0,
    outgoingCount: 0,
    netFlowUsdt: 0,
    totalUsers: 0,
    connectedWallets: 0,
    totalUsdtBalance: 0,
    confirmedTxs: 0,
    pendingTxs: 0,
    failedTxs: 0,
    totalTransactions: 0,
    confirmedRate: 100
  };

  const chartData = dashboardData?.chartData || [];
  const methodBreakdown = dashboardData?.methodBreakdown || [];
  const topWallets = dashboardData?.topWallets || [];
  const recentTxs = dashboardData?.recentTransactions || [];
  const system = dashboardData?.system || {};

  const maxBar = Math.max(...chartData.map((d) => Math.max(d.deposits || 0, d.withdrawals || 0)), 100);
  const maxReg = Math.max(...chartData.map((d) => Math.max(d.registrations || 0, d.walletsCreated || 0)), 2);

  // SVG path helper for Registrations & Wallet Activity chart
  const buildPolyline = (field, height = 140, width = 520) => {
    if (chartData.length === 0) return '';
    const step = chartData.length > 1 ? width / (chartData.length - 1) : width;
    return chartData
      .map((d, idx) => {
        const x = Math.round(idx * step);
        const val = d[field] || 0;
        const y = Math.round(height - (val / maxReg) * (height - 16) - 8);
        return `${x},${y}`;
      })
      .join(' ');
  };

  // Donut chart segments (precomputed purely)
  const methodColors = ['#3B82F6', '#8B5CF6', '#06B6D4', '#10B981'];
  const totalMethodCount = methodBreakdown.reduce((s, m) => s + m.count, 0) || 1;
  const donutSegments = methodBreakdown.reduce((acc, m, i) => {
    const circumference = 2 * Math.PI * 36;
    const slice = (m.count / totalMethodCount) * circumference;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      ...m,
      color: methodColors[i % methodColors.length],
      dashArray: `${slice} ${circumference - slice}`,
      dashOffset: -prevOffset,
      nextOffset: prevOffset + slice
    });
    return acc;
  }, []);

  return (
    <div className="space-y-5">
      {/* Header + Time Range Filter Bar (BackOffice360 Style) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Analytics Dashboard</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time TRON TRC-20 USDT custody metrics, user registrations, and blockchain flow
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[#111827] border border-slate-800">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => onChangeRange(r.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                  selectedRange === r.key
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 px-2 hidden sm:block font-mono">
            Updated: {system.updatedAt ? new Date(system.updatedAt).toLocaleTimeString() : '--:--'}
          </div>

          {onOpenAddFunds && (
            <button
              onClick={onOpenAddFunds}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Admin Funds</span>
            </button>
          )}

          <button
            onClick={() => onNavigate('transfers')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send USDT to User</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#131B2E] hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-white transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 5 Vibrant Gradient KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Incoming USDT */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-950/40 relative overflow-hidden">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-50/90">
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>Total Incoming USDT</span>
          </div>
          <div className="text-2xl font-extrabold mt-2 tracking-tight">
            ${Number(metrics.totalIncomingUsdt || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-50/85 mt-0.5">
            {metrics.incomingCount} incoming transactions
          </div>
          <SparkBars values={chartData.map((d) => d.deposits || 0)} />
        </div>

        {/* Card 2: Total Outgoing USDT */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-950/40 relative overflow-hidden">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-50/90">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Total Outgoing USDT</span>
          </div>
          <div className="text-2xl font-extrabold mt-2 tracking-tight">
            ${Number(metrics.totalOutgoingUsdt || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-orange-50/85 mt-0.5">
            {metrics.outgoingCount} outgoing transactions
          </div>
          <SparkBars values={chartData.map((d) => d.withdrawals || 0)} />
        </div>

        {/* Card 3: Total Registered Users */}
        <div
          onClick={() => onNavigate('users')}
          className="p-4 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-950/40 relative overflow-hidden cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-50/90">
            <Users className="w-3.5 h-3.5" />
            <span>Registered Users</span>
          </div>
          <div className="text-2xl font-extrabold mt-2 tracking-tight">{metrics.totalUsers}</div>
          <div className="text-[11px] text-blue-100/85 mt-0.5">
            Click to manage users &rarr;
          </div>
          <SparkBars values={chartData.map((d) => d.registrations || 0)} />
        </div>

        {/* Card 4: Connected Wallets */}
        <div
          onClick={() => onNavigate('wallets')}
          className="p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-lg shadow-purple-950/40 relative overflow-hidden cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-50/90">
            <Wallet className="w-3.5 h-3.5" />
            <span>Connected Wallets</span>
          </div>
          <div className="text-2xl font-extrabold mt-2 tracking-tight">{metrics.connectedWallets}</div>
          <div className="text-[11px] text-purple-100/85 mt-0.5">
            Reserve: ${Number(metrics.totalUsdtBalance || 0).toLocaleString()} USDT
          </div>
          <SparkBars values={chartData.map((d) => d.walletsCreated || 0)} />
        </div>

        {/* Card 5: Pending & Confirmed */}
        <div
          onClick={() => onNavigate('transactions')}
          className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-lg shadow-cyan-950/40 relative overflow-hidden cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-50/90">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Pending &amp; Confirmed</span>
          </div>
          <div className="text-2xl font-extrabold mt-2 tracking-tight">
            {metrics.confirmedTxs} <span className="text-sm font-semibold text-cyan-100">/ {metrics.pendingTxs} pend</span>
          </div>
          <div className="text-[11px] text-cyan-50/85 mt-0.5">
            {metrics.confirmedRate}% confirmation rate
          </div>
          <SparkBars values={chartData.map((d) => d.total || 1)} />
        </div>
      </div>

      {/* Wide Net Flow Strip */}
      <div className="px-5 py-4 rounded-2xl bg-[#131B2E] border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Net USDT Flow</div>
            <div className={`text-xl font-extrabold ${metrics.netFlowUsdt >= 0 ? 'text-emerald-400' : 'text-orange-400'}`}>
              {metrics.netFlowUsdt >= 0 ? '+' : ''}${Number(metrics.netFlowUsdt || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-800 hidden sm:block" />
          <div className="text-xs text-slate-400">
            <div>Incoming - Outgoing</div>
            <div className="font-mono text-slate-300">
              ${Number(metrics.totalIncomingUsdt || 0).toLocaleString()} - ${Number(metrics.totalOutgoingUsdt || 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <div>
            <div className="text-base font-bold text-cyan-400">{metrics.totalTransactions}</div>
            <div className="text-[10px] text-slate-400">Total Transactions</div>
          </div>
          <div>
            <div className="text-base font-bold text-blue-400">{metrics.confirmedRate}%</div>
            <div className="text-[10px] text-slate-400">Confirmation Rate</div>
          </div>
          <button
            onClick={() => onNavigate('monitor')}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-blue-500/50 text-slate-200 text-[11px] font-semibold transition-colors"
          >
            {system.networkName || 'Nile Testnet'} &bull; Monitor
          </button>
        </div>
      </div>

      {/* Middle 2-Column Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Chart: Registrations & Wallet Activity */}
        <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Registrations &amp; Wallet Growth</h3>
              <p className="text-[11px] text-slate-400">Daily user signups &amp; connected TRC-20 wallets</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Users
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Wallets
              </span>
            </div>
          </div>

          <div className="h-44 w-full">
            <svg viewBox="0 0 520 140" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((p) => (
                <line
                  key={p}
                  x1="0"
                  y1={140 * p}
                  x2="520"
                  y2={140 * p}
                  stroke="#1E293B"
                  strokeDasharray="3 3"
                />
              ))}
              {chartData.length > 1 && (
                <>
                  <polygon
                    fill="url(#regGrad)"
                    points={`0,140 ${buildPolyline('registrations')} 520,140`}
                  />
                  <polyline
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    points={buildPolyline('registrations')}
                  />
                  <polyline
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.5"
                    points={buildPolyline('walletsCreated')}
                  />
                </>
              )}
            </svg>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
            <span>{chartData[0]?.day || '-'}</span>
            <span>{chartData[Math.floor(chartData.length / 2)]?.day || '-'}</span>
            <span>{chartData[chartData.length - 1]?.day || '-'}</span>
          </div>
        </div>

        {/* Right Chart: Incoming vs Outgoing USDT Volume */}
        <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Incoming &amp; Outgoing USDT Volume</h3>
              <p className="text-[11px] text-slate-400">Daily deposits vs withdrawals comparison</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> Incoming
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-400" /> Outgoing
              </span>
            </div>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 px-1 pb-2 border-b border-slate-800">
            {chartData.map((d, idx) => {
              const inH = Math.max(4, Math.round(((d.deposits || 0) / maxBar) * 140));
              const outH = Math.max(4, Math.round(((d.withdrawals || 0) / maxBar) * 140));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center group relative">
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none bg-slate-950 border border-slate-700 text-[10px] rounded-lg p-1.5 z-20 whitespace-nowrap">
                    <div className="font-bold text-white">{d.day}</div>
                    <div className="text-emerald-400">In: ${Number(d.deposits || 0).toLocaleString()}</div>
                    <div className="text-orange-400">Out: ${Number(d.withdrawals || 0).toLocaleString()}</div>
                  </div>
                  <div className="w-full flex items-end justify-center gap-0.5">
                    <div style={{ height: `${inH}px` }} className="w-1/2 max-w-[12px] bg-emerald-400 rounded-t-sm" />
                    <div style={{ height: `${outH}px` }} className="w-1/2 max-w-[12px] bg-orange-400 rounded-t-sm" />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2">
            <span>{chartData[0]?.day || '-'}</span>
            <span>{chartData[Math.floor(chartData.length / 2)]?.day || '-'}</span>
            <span>{chartData[chartData.length - 1]?.day || '-'}</span>
          </div>
        </div>
      </div>

      {/* Bottom 3 Analytics Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Widget 1: Transaction Funnel */}
        <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90 space-y-3.5">
          <h3 className="text-sm font-bold text-white">Transaction Funnel</h3>
          {[
            { label: 'Total Transactions', val: metrics.totalTransactions, color: 'bg-blue-500', pct: 100 },
            { label: 'Confirmed On-Chain', val: metrics.confirmedTxs, color: 'bg-emerald-500', pct: metrics.confirmedRate },
            {
              label: 'Pending Confirmation',
              val: metrics.pendingTxs,
              color: 'bg-amber-500',
              pct: metrics.totalTransactions ? Math.round((metrics.pendingTxs / metrics.totalTransactions) * 100) : 0
            },
            {
              label: 'Failed / Dropped',
              val: metrics.failedTxs,
              color: 'bg-rose-500',
              pct: metrics.totalTransactions ? Math.round((metrics.failedTxs / metrics.totalTransactions) * 100) : 0
            }
          ].map((row) => (
            <div key={row.label} className="space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">{row.label}</span>
                <span className="font-mono text-white font-bold">
                  {row.val} <span className="text-slate-400 font-normal">({row.pct}%)</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div style={{ width: `${Math.min(100, row.pct)}%` }} className={`h-full rounded-full ${row.color}`} />
              </div>
            </div>
          ))}
        </div>

        {/* Widget 2: Top Connected Wallets */}
        <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Top Connected Wallets</h3>
            <button onClick={() => onNavigate('wallets')} className="text-[11px] text-blue-400 hover:text-blue-300">
              All Wallets &rarr;
            </button>
          </div>
          {topWallets.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">No wallets registered yet.</div>
          ) : (
            topWallets.map((w, i) => {
              const maxBal = Math.max(topWallets[0]?.balanceUSDT || 1, 1);
              const pct = Math.max(6, Math.round((w.balanceUSDT / maxBal) * 100));
              const barColors = ['bg-emerald-400', 'bg-blue-400', 'bg-violet-400', 'bg-cyan-400', 'bg-amber-400'];
              return (
                <div key={w.address} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 truncate max-w-[165px]" title={w.address}>
                      {w.label}
                    </span>
                    <span className="font-mono font-bold text-white">
                      ${Number(w.balanceUSDT).toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${barColors[i % barColors.length]}`} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Widget 3: Transfer Methods Donut */}
        <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90">
          <h3 className="text-sm font-bold text-white mb-4">Transfer &amp; Channel Methods</h3>
          <div className="flex items-center gap-5">
            <svg viewBox="0 0 100 100" className="w-28 h-28 shrink-0 -rotate-90">
              <circle cx="50" cy="50" r="36" fill="transparent" stroke="#1E293B" strokeWidth="14" />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.name}
                  cx="50"
                  cy="50"
                  r="36"
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="14"
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                />
              ))}
            </svg>

            <div className="flex-1 space-y-2 text-xs">
              {methodBreakdown.map((m, i) => (
                <div key={m.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300 truncate">
                    <span
                      style={{ backgroundColor: methodColors[i % methodColors.length] }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span className="truncate">{m.name}</span>
                  </span>
                  <span className="font-mono text-white font-semibold">{m.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions + Quick TXID Jump */}
      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800/90">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Latest Blockchain &amp; Ledger Activity</h3>
            <p className="text-[11px] text-slate-400">Live TRC-20 deposits, withdrawals, and TXID audit feed</p>
          </div>
          <button
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-400 text-xs font-semibold transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search by TXID ({metrics.totalTransactions})</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="pb-3">Type</th>
                <th className="pb-3">TXID</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">From &rarr; To</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {recentTxs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-500">
                    No transactions in this time range.
                  </td>
                </tr>
              ) : (
                recentTxs.slice(0, 6).map((tx) => (
                  <tr key={tx._id || tx.txHash} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          tx.type === 'DEPOSIT'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : tx.type === 'WITHDRAWAL'
                            ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-slate-400">
                      {tx.txHash ? `${tx.txHash.substring(0, 10)}...${tx.txHash.substring(tx.txHash.length - 6)}` : '-'}
                    </td>
                    <td className="py-3 font-bold text-white">
                      ${Number(tx.amount || 0).toLocaleString()} <span className="text-[10px] text-emerald-400">USDT</span>
                    </td>
                    <td className="py-3 font-mono text-[11px] text-slate-400">
                      {tx.fromAddress?.substring(0, 6)}... &rarr; {tx.toAddress?.substring(0, 6)}...
                    </td>
                    <td className="py-3">
                      <span
                        className={`text-[11px] font-semibold ${
                          tx.status === 'CONFIRMED'
                            ? 'text-emerald-400'
                            : tx.status === 'PENDING'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={tx.explorerUrl || `https://nile.tronscan.org/#/transaction/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium"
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
