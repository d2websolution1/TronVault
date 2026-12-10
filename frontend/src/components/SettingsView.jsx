import React, { useState } from 'react';
import {
  Sliders,
  Database,
  Globe,
  Key,
  ShieldCheck,
  Check,
  Copy,
  ExternalLink,
  Info
} from 'lucide-react';

export default function SettingsView({
  systemInfo,
  onSwitchNetwork
}) {
  const [copiedKey, setCopiedKey] = useState(null);

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="w-5 h-5 text-red-500" />
          <span>TRON & System Configuration</span>
        </h2>
        <p className="text-gray-400 mt-1">
          TRC-20 smart contracts, TronGrid APIs, network switcher, and MongoDB Atlas settings.
        </p>
      </div>

      {/* Network Configuration */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-4">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <Globe className="w-4 h-4 text-cyan-400" />
          <span>TRON Blockchain Network</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'nile',
              name: 'Nile Testnet',
              desc: 'Recommended for TRC-20 testing & dev.',
              contract: 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj'
            },
            {
              id: 'shasta',
              name: 'Shasta Testnet',
              desc: 'Official TRON Foundation test network.',
              contract: 'TG3XXyExBkPp9nzdajDZsozEu4B5U2U2L7'
            },
            {
              id: 'mainnet',
              name: 'TRON Mainnet',
              desc: 'Production blockchain with genuine USDT.',
              contract: 'TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6'
            }
          ].map((net) => {
            const isSelected = systemInfo?.network === net.id;
            return (
              <div
                key={net.id}
                onClick={() => onSwitchNetwork(net.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-red-600/10 border-red-500 text-white'
                    : 'bg-gray-950/60 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-sm text-white">{net.name}</span>
                  {isSelected && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
                </div>
                <div className="text-[11px] text-gray-400 mb-2">{net.desc}</div>
                <div className="text-[10px] font-mono text-gray-500 break-all bg-gray-900/80 p-1 rounded">
                  {net.contract}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contract & API Info */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-4">
        <div className="flex items-center gap-2 text-white font-bold text-sm">
          <Key className="w-4 h-4 text-amber-400" />
          <span>Active TRC-20 Smart Contract & RPC Endpoints</span>
        </div>

        <div className="space-y-3 font-mono">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-gray-500 block uppercase font-sans font-semibold">
                USDT Contract Address
              </span>
              <span className="text-gray-200 select-all">{systemInfo?.usdtContract}</span>
            </div>
            <button
              onClick={() => copyToClipboard(systemInfo?.usdtContract, 'contract')}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300"
            >
              {copiedKey === 'contract' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-gray-500 block uppercase font-sans font-semibold">
                TRON FullNode RPC
              </span>
              <span className="text-gray-200 select-all">{systemInfo?.fullHost}</span>
            </div>
            <button
              onClick={() => copyToClipboard(systemInfo?.fullHost, 'rpc')}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300"
            >
              {copiedKey === 'rpc' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* MongoDB Atlas Setup Guide */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>MongoDB Atlas Connection Status</span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
              systemInfo?.database?.connected
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
            }`}
          >
            {systemInfo?.database?.connected ? 'Atlas Connected' : 'In-Memory Cache Active (Self-Sustaining)'}
          </span>
        </div>

        <p className="text-gray-400">
          To connect your own MongoDB Atlas Cloud Cluster, configure <code className="text-white">backend/.env</code>:
        </p>

        <div className="p-3 rounded-xl bg-gray-950 border border-gray-800 font-mono text-[11px] text-emerald-400 break-all select-all">
          MONGODB_URI=mongodb+srv://admin:yourpassword@cluster0.abcde.mongodb.net/tron_admin?retryWrites=true&w=majority
        </div>

        <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-800 flex items-start gap-2 text-gray-400">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            The backend features zero-downtime persistence with an automatic cache layer: all wallets and transactions remain fully functional even if MongoDB is offline or connecting!
          </p>
        </div>
      </div>
    </div>
  );
}
