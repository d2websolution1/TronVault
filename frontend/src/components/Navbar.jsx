import React, { useState } from 'react';
import {
  Layers,
  Database,
  RefreshCw,
  Wallet,
  CheckCircle,
  ChevronDown,
  Globe,
  LogOut,
  User as UserIcon,
  Shield
} from 'lucide-react';

export default function Navbar({
  currentUser,
  systemInfo,
  tronLinkState,
  onConnectTronLink,
  onSyncAll,
  onSwitchNetwork,
  onGoToWebsite,
  onLogout,
  isSyncing
}) {
  const [networkDropdown, setNetworkDropdown] = useState(false);

  const networks = [
    { key: 'nile', name: 'Nile Testnet', badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' },
    { key: 'shasta', name: 'Shasta Testnet', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
    { key: 'mainnet', name: 'TRON Mainnet', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' }
  ];

  const currentNet = networks.find((n) => n.key === systemInfo?.network) || networks[0];
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-gray-800 bg-[#0B0F19]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-2">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-red-600/20 shrink-0">
          <Layers className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">TRONVault</h1>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
              {isAdmin ? 'Admin Suite' : 'User Portal'}
            </span>
          </div>
          <p className="text-[11px] text-gray-400 hidden sm:block">USDT Management &amp; Blockchain Gateway</p>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Back to Website */}
        <button
          onClick={onGoToWebsite}
          title="View Public Website"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-800 bg-gray-900/70 hover:bg-gray-800 text-gray-300 hover:text-white text-xs font-medium transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span>Website</span>
        </button>

        {/* Network Selector Dropdown (Admin interactive, User read-only pill) */}
        <div className="relative">
          <button
            onClick={() => isAdmin && setNetworkDropdown(!networkDropdown)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${currentNet.badge} ${
              !isAdmin ? 'cursor-default' : ''
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
            <span className="hidden md:inline">{currentNet.name}</span>
            {isAdmin && <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
          </button>

          {isAdmin && networkDropdown && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-gray-900 border border-gray-800 shadow-2xl p-1 z-50">
              <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Select TRON Network
              </div>
              {networks.map((net) => (
                <button
                  key={net.key}
                  onClick={() => {
                    onSwitchNetwork(net.key);
                    setNetworkDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between hover:bg-gray-800 transition-colors ${
                    systemInfo?.network === net.key ? 'text-white font-semibold bg-gray-800/60' : 'text-gray-400'
                  }`}
                >
                  <span>{net.name}</span>
                  {systemInfo?.network === net.key && <CheckCircle className="w-3.5 h-3.5 text-red-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* MongoDB Status */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-800 bg-gray-900/60 text-xs text-gray-300">
          <Database className={`w-3.5 h-3.5 ${systemInfo?.database?.connected ? 'text-emerald-400' : 'text-cyan-400'}`} />
          <span className="truncate max-w-[130px]">
            {systemInfo?.database?.connected ? 'MongoDB Atlas' : 'DB / In-Memory'}
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              systemInfo?.database?.connected ? 'bg-emerald-400' : 'bg-cyan-400 animate-pulse'
            }`}
          />
        </div>

        {/* Sync All Button */}
        <button
          onClick={onSyncAll}
          disabled={isSyncing}
          title="Refresh Wallets & Balances from TRON Network"
          className="p-2 rounded-lg border border-gray-800 bg-gray-900/80 text-gray-300 hover:text-white hover:border-gray-700 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-red-400' : ''}`} />
        </button>

        {/* TronLink Connect Button */}
        {tronLinkState?.connected ? (
          <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-400 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <div className="flex flex-col text-left">
              <span className="font-mono font-medium">
                {tronLinkState.address.substring(0, 5)}...{tronLinkState.address.substring(tronLinkState.address.length - 4)}
              </span>
              <span className="text-[10px] text-emerald-400/80">
                {tronLinkState.balanceTRX} TRX
              </span>
            </div>
          </div>
        ) : (
          <button
            onClick={onConnectTronLink}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-medium shadow-md shadow-red-600/20 transition-all"
          >
            <Wallet className="w-4 h-4" />
            <span className="hidden md:inline">TronLink</span>
          </button>
        )}

        {/* User Badge + Logout */}
        {currentUser && (
          <div className="flex items-center gap-2 pl-2 border-l border-gray-800">
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-gray-900 border border-gray-800 text-xs">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <UserIcon className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span className="font-semibold text-white max-w-[110px] truncate">{currentUser.name}</span>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-2 rounded-lg border border-gray-800 bg-gray-900/80 text-gray-400 hover:text-rose-400 hover:border-rose-500/30 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
