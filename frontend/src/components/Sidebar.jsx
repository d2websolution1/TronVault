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
  Users
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, systemInfo, currentUser }) {
  const isAdmin = currentUser?.role === 'admin';

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      description: isAdmin ? 'Platform Analytics' : 'My Portfolio'
    },
    {
      id: 'wallets',
      label: isAdmin ? 'Multi-Wallet' : 'My Wallets',
      icon: WalletCards,
      description: isAdmin ? 'Deposit & Hot Wallets' : 'TRC-20 Addresses'
    },
    {
      id: 'transfers',
      label: 'USDT Transfers',
      icon: ArrowLeftRight,
      description: 'Send TRC20 Tokens'
    },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: History,
      description: 'Audit & Explorer'
    },
    {
      id: 'simulator',
      label: 'Testnet Simulator',
      icon: Zap,
      description: 'Mock Faucet & Flow'
    },
    ...(isAdmin
      ? [
          {
            id: 'users',
            label: 'Registered Users',
            icon: Users,
            description: 'Accounts & Balances'
          },
          {
            id: 'settings',
            label: 'TRON Config',
            icon: Sliders,
            description: 'APIs & Contracts'
          }
        ]
      : [])
  ];

  return (
    <aside className="w-64 border-r border-gray-800 bg-[#0B0F19] flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      {/* Navigation items */}
      <div className="p-4 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">
          Menu Navigation
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all group ${
                isActive
                  ? 'bg-red-600/10 text-white border border-red-500/25 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-900/60'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-900 text-gray-400 group-hover:text-gray-200 group-hover:bg-gray-800'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 overflow-hidden">
                <div className={`text-xs font-semibold leading-tight ${isActive ? 'text-white' : 'text-gray-300'}`}>
                  {item.label}
                </div>
                <div className="text-[10px] text-gray-500 truncate mt-0.5">
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Network & Contract Footer Card */}
      <div className="p-4 m-3 rounded-xl bg-gray-900/60 border border-gray-800/80">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-gray-300">
          <Coins className="w-4 h-4 text-emerald-400" />
          <span>Active Contract</span>
        </div>
        <div className="text-[11px] font-mono text-gray-400 break-all bg-gray-950 p-1.5 rounded border border-gray-800">
          {systemInfo?.usdtContract || 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj'}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px]">
          <span className="text-gray-500">Explorer</span>
          <a
            href={systemInfo?.explorer || 'https://nile.tronscan.org'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors"
          >
            <span>TronScan</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </aside>
  );
}
