import React, { useState } from 'react';
import {
  Shield,
  Layers,
  Database,
  RefreshCw,
  Wallet,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ChevronDown
} from 'lucide-react';

export default function Navbar({
  systemInfo,
  tronLinkState,
  onConnectTronLink,
  onSyncAll,
  onSwitchNetwork,
  isSyncing
}) {
  const [networkDropdown, setNetworkDropdown] = useState(false);

  const networks = [
    { key: 'nile', name: 'Nile Testnet', badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' },
    { key: 'shasta', name: 'Shasta Testnet', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
    { key: 'mainnet', name: 'TRON Mainnet', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' }
  ];

  const currentNet = networks.find((n) => n.key === systemInfo?.network) || networks[0];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-gray-800 bg-[#0B0F19]/90 backdrop-blur-md px-6 flex items-center justify-between">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-red-600/20">
          <Layers className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-white">TRON TRC-20</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
              Admin Suite
            </span>
          </div>
          <p className="text-xs text-gray-400">USDT Management & Blockchain Gateway</p>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Network Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setNetworkDropdown(!networkDropdown)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${currentNet.badge}`}
          >
            <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
            <span>{currentNet.name}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {networkDropdown && (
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
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-800 bg-gray-900/60 text-xs text-gray-300">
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
          title="Refresh All Wallets & Balances from TRON Network"
          className="p-2 rounded-lg border border-gray-800 bg-gray-900/80 text-gray-300 hover:text-white hover:border-gray-700 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-red-400' : ''}`} />
        </button>

        {/* TronLink Connect Button */}
        {tronLinkState?.connected ? (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-400 text-xs">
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
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-medium shadow-md shadow-red-600/20 transition-all"
          >
            <Wallet className="w-4 h-4" />
            <span>Connect TronLink</span>
          </button>
        )}
      </div>
    </header>
  );
}
