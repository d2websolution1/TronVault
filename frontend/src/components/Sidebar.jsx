import React from 'react';
import {
  LayoutDashboard,
  WalletCards,
  ArrowLeftRight,
  History,
  Zap,
  Sliders,
  ExternalLink,
  Coins,
  Users,
  Activity,
  ClipboardList,
  LogOut,
  ArrowDownLeft,
  PlugZap,
  UserCog,
  HandCoins
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, systemInfo, currentUser, onLogout }) {
  const isAdmin = currentUser?.role === 'admin';

  if (!isAdmin) {
    // User Portal Sidebar — TRON Dark Pill Style (Image 2 Reference)
    const userItems = [
      { id: 'dashboard', label: 'overview', icon: LayoutDashboard },
      { id: 'connect', label: 'connect wallet', icon: PlugZap },
      { id: 'receive', label: 'receive usdt', icon: ArrowDownLeft },
      { id: 'request', label: 'request usdt', icon: HandCoins },
      { id: 'transfers', label: 'send usdt', icon: ArrowLeftRight },
      { id: 'transactions', label: 'history', icon: History },
      { id: 'wallets', label: 'multi-wallet', icon: WalletCards },
      { id: 'profile', label: 'profile', icon: UserCog }
    ];

    return (
      <aside className="w-64 border-r border-gray-900 bg-[#05070C] flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)] p-5">
        <div className="space-y-6">
          {/* TRON Brand Mark */}
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-7 h-7 rounded-lg bg-white text-gray-950 flex items-center justify-center font-black text-xs">
              T
            </div>
            <span className="text-lg font-extrabold tracking-widest text-white uppercase">TRON</span>
          </div>

          {/* Pill Navigation Buttons */}
          <nav className="space-y-3">
            {userItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                    isActive
                      ? 'bg-white text-gray-950 font-bold shadow-lg shadow-white/10'
                      : 'border border-gray-800 text-gray-300 hover:border-gray-600 hover:text-white bg-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Network Footer */}
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#0A0E17] border border-gray-800/80">
            <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1.5">
              <span>Network</span>
              <span className="text-cyan-400 font-semibold">{systemInfo?.networkName || 'Nile'}</span>
            </div>
            <a
              href={systemInfo?.explorer || 'https://nile.tronscan.org'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between text-[11px] text-gray-300 hover:text-cyan-400 transition-colors"
            >
              <span>TronScan Explorer</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {onLogout && (
            <button
              onClick={onLogout}
              className="w-full py-2.5 rounded-full border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Admin Suite Sidebar — BackOffice360 Style (Image 1 Reference)
  const adminItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, description: 'Analytics & KPIs' },
    { id: 'requests', label: 'Fund Requests', icon: HandCoins, description: 'Approve & Payout' },
    { id: 'users', label: 'User Management', icon: Users, description: 'Accounts & Roles' },
    { id: 'wallets', label: 'Connected Wallets', icon: WalletCards, description: 'TRC-20 Custody' },
    { id: 'transactions', label: 'Transactions & TXID', icon: History, description: 'In/Out & TXID Search' },
    { id: 'transfers', label: 'Send USDT to User', icon: ArrowLeftRight, description: 'Direct Admin Payout' },
    { id: 'simulator', label: 'Testnet Simulator', icon: Zap, description: 'Faucet & Stress Test' },
    { id: 'monitor', label: 'API & Chain Monitor', icon: Activity, description: 'TronGrid & Services' },
    { id: 'audit', label: 'Audit Logs', icon: ClipboardList, description: 'Security & Activity' },
    { id: 'settings', label: 'Configuration', icon: Sliders, description: 'Network & Contracts' }
  ];

  return (
    <aside className="w-64 border-r border-slate-800/90 bg-[#0D1322] flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-4">
        {/* BackOffice Profile Pill */}
        <div className="p-3 rounded-2xl bg-[#131B2E] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white">TRONBackOffice</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <div className="text-[11px] text-slate-400 truncate">{currentUser?.email}</div>
          <span className="inline-block px-2 py-0.5 rounded-md bg-blue-600/20 text-blue-400 border border-blue-500/30 text-[10px] font-bold uppercase">
            super_admin
          </span>
        </div>

        {/* Navigation Items */}
        <div className="space-y-1">
          {adminItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs font-semibold leading-tight">{item.label}</div>
                  <div className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contract + Logout */}
      <div className="p-4 space-y-3">
        <div className="p-3 rounded-xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-semibold text-slate-300">
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            <span>USDT Contract</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 break-all">
            {systemInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj'}
          </div>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/20 transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
}
