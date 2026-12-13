import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  RefreshCw,
  Flame,
  ExternalLink,
  Wallet
} from 'lucide-react';
import { getTrxPrice } from '../services/api';

const RingStat = ({ percent, color, label, value }) => {
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#0A0E17] border border-gray-800/80">
      <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
          <circle cx="32" cy="32" r={r} fill="transparent" stroke="#1F2937" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="transparent"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute text-xs font-bold text-white">{Math.round(percent)}%</span>
      </div>
      <div>
        <div className="text-xs font-bold text-white">{value}</div>
        <div className="text-[11px] text-gray-400">{label}</div>
      </div>
    </div>
  );
};

export default function UserDashboardView({
  currentUser,
  dashboardData,
  wallets,
  tronLinkState,
  userNotice = '',
  onNavigate,
  onQuickFaucet,
  onSyncAll,
  isSyncing
}) {
  const [balanceTab, setBalanceTab] = useState('available'); // 'available' | 'pending'
  const [chartAsset, setChartAsset] = useState('USDT'); // 'USDT' | 'TRX' | 'USD'
  const [swapInput, setSwapInput] = useState('100');
  const [swapFromTrx, setSwapFromTrx] = useState(true);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [trxPrice, setTrxPrice] = useState(null);

  useEffect(() => {
    getTrxPrice()
      .then((res) => {
        if (res?.data?.trxUsd) setTrxPrice(Number(res.data.trxUsd));
      })
      .catch(() => {});
  }, []);

  const metrics = dashboardData?.metrics || {
    totalUsdtBalance: 0,
    totalTrxBalance: 0,
    pendingVolumeUsdt: 0,
    confirmedTxs: 0,
    pendingTxs: 0,
    totalTransactions: 0,
    confirmedRate: 100
  };
  const chartData = dashboardData?.chartData || [];
  const recentTxs = dashboardData?.recentTransactions || [];
  const system = dashboardData?.system || {};

  const primaryAddress =
    currentUser?.walletAddress ||
    wallets[0]?.address ||
    tronLinkState?.address ||
    'Not provisioned yet';

  const copyPrimaryAddress = () => {
    if (!primaryAddress || primaryAddress.includes('Not ')) return;
    navigator.clipboard.writeText(primaryAddress);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  // Live TRX <-> USDT market conversion from CoinGecko via backend
  const parsedInput = parseFloat(swapInput) || 0;
  const convertedOutput = !trxPrice
    ? '--'
    : swapFromTrx
    ? (parsedInput * trxPrice).toFixed(2)
    : (parsedInput / trxPrice).toFixed(2);

  // Build SVG smooth area path strictly from real chartData
  const series = chartData.length > 0
    ? chartData.map((d) =>
        chartAsset === 'TRX'
          ? Number(d.total || 0)
          : Math.max(0, Number(d.deposits || 0) - Number(d.withdrawals || 0))
      )
    : [0, 0, 0, 0, 0, 0, 0];

  const maxVal = Math.max(...series, 1);
  const minVal = Math.min(...series, 0);
  const span = Math.max(maxVal - minVal, 1);
  const pts = series.map((v, i) => {
    const x = series.length > 1 ? Math.round((i / (series.length - 1)) * 460) : 230;
    const y = Math.round(130 - ((v - minVal) / span) * 100 - 12);
    return `${x},${y}`;
  });
  const polylinePoints = pts.join(' ');

  const confirmedPct = metrics.totalTransactions
    ? (metrics.confirmedTxs / metrics.totalTransactions) * 100
    : 100;
  const pendingPct = metrics.totalTransactions
    ? (metrics.pendingTxs / metrics.totalTransactions) * 100
    : 0;

  return (
    <div className="space-y-6">
      {userNotice && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-semibold flex items-center justify-between gap-3">
          <span>{userNotice}</span>
          <button
            onClick={() => onNavigate('request')}
            className="px-3 py-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 shrink-0"
          >
            View Requests &rarr;
          </button>
        </div>
      )}

      {/* Top Current Balance Header (Image 2 TRON Aesthetic) */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Current Balance
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setBalanceTab('available')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                  balanceTab === 'available'
                    ? 'bg-cyan-400 text-gray-950'
                    : 'border border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                available
              </button>
              <button
                onClick={() => setBalanceTab('pending')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                  balanceTab === 'pending'
                    ? 'bg-cyan-400 text-gray-950'
                    : 'border border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                pending
              </button>
            </div>

            <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {balanceTab === 'available'
                ? `$${Number(metrics.totalUsdtBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                : `$${Number(metrics.pendingVolumeUsdt || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
              <span className="text-sm font-bold text-cyan-400 ml-2">USDT</span>
            </div>

            <div className="px-3 py-1 rounded-full bg-gray-900 border border-gray-800 text-xs font-mono text-gray-300">
              {Number(metrics.totalTrxBalance || 0).toFixed(3)} <span className="text-cyan-400 font-bold">TRX</span>
            </div>
          </div>

          {/* Primary Address Chip */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500">Wallet Address:</span>
            <button
              onClick={copyPrimaryAddress}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-900/90 border border-gray-800 hover:border-cyan-500/40 font-mono text-gray-200 transition-colors"
            >
              <Wallet className="w-3.5 h-3.5 text-cyan-400" />
              <span className="truncate max-w-[230px] sm:max-w-none">{primaryAddress}</span>
              {copiedAddr ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
            </button>
          </div>
        </div>

        {/* Quick Action Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('transfers')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white text-gray-950 hover:bg-gray-200 text-xs font-bold transition-all"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Send USDT</span>
          </button>
          <button
            onClick={() => onNavigate('receive')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-700 hover:border-cyan-400 text-white text-xs font-semibold transition-all"
          >
            <ArrowDownLeft className="w-4 h-4 text-cyan-400" />
            <span>Receive</span>
          </button>
          <button
            onClick={onQuickFaucet}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-all"
          >
            <Flame className="w-3.5 h-3.5 text-emerald-400" />
            <span>Request +5k USDT</span>
          </button>
          <button
            onClick={onSyncAll}
            disabled={isSyncing}
            className="p-2.5 rounded-full border border-gray-800 hover:border-gray-600 text-gray-300 hover:text-white transition-all disabled:opacity-50"
            title="Sync Live Chain Balance"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Middle Section: Coin Value Area Chart + TRX/USDT Swap Widget (Image 2 Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coin Value Area Chart */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-[#070B12] border border-gray-800/90 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  coin value <span className="text-xs font-normal text-gray-500 ml-1">recent flow</span>
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {['USDT', 'TRX', 'USD'].map((asset) => (
                  <button
                    key={asset}
                    onClick={() => setChartAsset(asset)}
                    className={`px-3.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      chartAsset === asset
                        ? 'bg-cyan-400 text-gray-950 font-bold'
                        : 'border border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {asset}
                  </button>
                ))}
              </div>
            </div>

            {/* Cyan Area Chart */}
            <div className="mt-6 h-44 w-full">
              <svg viewBox="0 0 460 140" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="tronCyanArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0.25, 0.5, 0.75, 1].map((p) => (
                  <line
                    key={p}
                    x1="0"
                    y1={130 * p}
                    x2="460"
                    y2={130 * p}
                    stroke="#111827"
                  />
                ))}
                <polygon
                  fill="url(#tronCyanArea)"
                  points={`0,130 ${polylinePoints} 460,130`}
                />
                <polyline
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  points={polylinePoints}
                />
              </svg>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-gray-900">
            <span>{chartData[0]?.day || 'Start'}</span>
            <span>{chartData[Math.floor(chartData.length / 2)]?.day || 'Mid'}</span>
            <span>{chartData[chartData.length - 1]?.day || 'Today'}</span>
          </div>
        </div>

        {/* Right Card: TRX <-> USDT Rate & Swap Calculator (Image 2 Phone Card Style) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#070B12] border border-gray-800/90 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white">Swap Coins &amp; Rate Estimator</h3>
              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                TRC-20 Live
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#0D121D] border border-gray-800 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="text-[11px] text-gray-400 mb-1">
                    {swapFromTrx ? 'TRX' : 'USDT'}
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={swapInput}
                    onChange={(e) => setSwapInput(e.target.value)}
                    className="w-full bg-transparent text-2xl font-bold text-white focus:outline-none"
                  />
                  <div className="text-[10px] text-gray-500 mt-0.5">
                    Available: {swapFromTrx ? `${Number(metrics.totalTrxBalance).toFixed(2)} TRX` : `$${Number(metrics.totalUsdtBalance).toFixed(2)} USDT`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSwapFromTrx(!swapFromTrx)}
                  className="w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 flex items-center justify-center text-cyan-400 transition-colors shrink-0"
                  title="Flip TRX / USDT"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>

                <div className="flex-1 text-right">
                  <div className="text-[11px] text-gray-400 mb-1">
                    {swapFromTrx ? 'USDT' : 'TRX'}
                  </div>
                  <div className="text-2xl font-bold text-cyan-400">{convertedOutput}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">
                    Estimated Output
                  </div>
                </div>
              </div>

              <div className="text-center text-[11px] font-mono text-gray-400 pt-2 border-t border-gray-800">
                {trxPrice ? `1 TRX = ${trxPrice} USDT (Live Market)` : 'Fetching live TRX market rate...'}
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Transfer / Swap Fee</span>
                <span className="text-emerald-400 font-semibold">~13.7 TRX (Gas) / Free Sim</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Network Load</span>
                <span className="text-cyan-400 font-semibold">{system.networkName || 'Nile'} &bull; Low</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('transfers')}
            className="mt-5 w-full py-3 rounded-full bg-white text-gray-950 hover:bg-gray-200 text-xs font-bold transition-all"
          >
            Proceed to Send / Transfer &rarr;
          </button>
        </div>
      </div>

      {/* Bottom: Latest Transactions + Circular Progress Rings (Image 2 Style) */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800/90 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">latest transactions</h3>
            <p className="text-xs text-gray-400">Real-time TRC-20 activity &amp; confirmation breakdown</p>
          </div>
          <button
            onClick={() => onNavigate('transactions')}
            className="px-4 py-1.5 rounded-full border border-gray-700 hover:border-white text-xs font-semibold text-gray-200 transition-colors self-start sm:self-auto"
          >
            all transactions &rarr;
          </button>
        </div>

        {/* Circular Rings Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <RingStat
            percent={confirmedPct}
            color="#EC4899"
            value={`${metrics.confirmedTxs} Confirmed`}
            label="Settled on TRON"
          />
          <RingStat
            percent={pendingPct}
            color="#FACC15"
            value={`${metrics.pendingTxs} Pending`}
            label="Awaiting Block"
          />
          <RingStat
            percent={metrics.confirmedRate || 100}
            color="#22D3EE"
            value={`${wallets.length} Wallet(s)`}
            label="Connected Addresses"
          />
        </div>

        {/* Mini Recent Feed */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 font-semibold">
                <th className="pb-2.5">Type</th>
                <th className="pb-2.5">TXID</th>
                <th className="pb-2.5">Amount</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5 text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-900 text-gray-300">
              {recentTxs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-6 text-center text-gray-500">
                    No transactions yet. Claim the Testnet Faucet or connect TronLink to start!
                  </td>
                </tr>
              ) : (
                recentTxs.slice(0, 5).map((tx) => (
                  <tr key={tx._id || tx.txHash} className="hover:bg-gray-900/40">
                    <td className="py-2.5 font-semibold text-white">{tx.type}</td>
                    <td className="py-2.5 font-mono text-gray-400">
                      {tx.txHash ? `${tx.txHash.substring(0, 10)}...${tx.txHash.substring(tx.txHash.length - 6)}` : '-'}
                    </td>
                    <td className="py-2.5 font-bold text-cyan-400">${Number(tx.amount || 0).toLocaleString()} USDT</td>
                    <td className="py-2.5">
                      <span className={tx.status === 'CONFIRMED' ? 'text-emerald-400' : 'text-amber-400'}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <a
                        href={tx.explorerUrl || `https://nile.tronscan.org/#/transaction/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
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
