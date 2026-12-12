import React, { useState, useEffect } from 'react';
import {
  Activity,
  Server,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Cpu,
  Globe
} from 'lucide-react';
import { getSystemMonitor } from '../services/api';

export default function ApiMonitorView() {
  const [monitor, setMonitor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchMonitor = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await getSystemMonitor();
      setMonitor(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to run health monitor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitor();
  }, []);

  const chain = monitor?.chainHealth || {};
  const services = monitor?.services || [];

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-400" />
            <span>API &amp; Blockchain Monitoring</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Live TronGrid RPC latency, TronWeb SDK block height, MongoDB Atlas status, and third-party service integrations.
          </p>
        </div>

        <button
          onClick={fetchMonitor}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Ping Live Nodes</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Live RPC / Node Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>TronWeb FullNode RPC</span>
            <Server className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-lg font-bold ${chain.rpc?.online ? 'text-emerald-400' : 'text-amber-400'}`}>
              {loading ? 'Checking...' : chain.rpc?.online ? 'ONLINE' : 'OFFLINE'}
            </span>
            {chain.rpc?.latencyMs != null && (
              <span className="text-xs font-mono text-slate-400">{chain.rpc.latencyMs} ms</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono">
            Block #{chain.rpc?.latestBlock || 'N/A'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>TronGrid v1 REST API</span>
            <Globe className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className={`text-lg font-bold ${chain.tronGridV1?.online ? 'text-emerald-400' : 'text-amber-400'}`}>
              {loading ? 'Checking...' : chain.tronGridV1?.online ? 'ONLINE' : `HTTP ${chain.tronGridV1?.statusCode || 'ERR'}`}
            </span>
            {chain.tronGridV1?.latencyMs != null && (
              <span className="text-xs font-mono text-slate-400">{chain.tronGridV1.latencyMs} ms</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {chain.hasApiKey ? 'TRON-PRO-API-KEY Active (3M/day)' : 'Public Tier (Add TRONGRID_API_KEY)'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active TRON Network</span>
            <Cpu className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-2 text-lg font-bold text-white">{chain.network || 'Nile Testnet'}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono truncate">{chain.usdtContract || '-'}</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Database Engine</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-lg font-bold text-white">
            {monitor?.database?.connected ? 'MongoDB Connected' : 'In-Memory Fallback'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 truncate">{monitor?.database?.host || 'Local'}</div>
        </div>
      </div>

      {/* Third-Party Services Matrix */}
      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">Third-Party Blockchain &amp; Infrastructure Services</h3>
            <p className="text-[11px] text-slate-400">TronGrid, TronLink, TronWeb SDK, TronScan &amp; Hosting readiness</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <a
              href="https://www.trongrid.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
            >
              <span>trongrid.io</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.tronlink.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>tronlink.org</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="pb-3">Service</th>
                <th className="pb-3">Purpose / Role</th>
                <th className="pb-3">Requirement</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {services.map((s) => (
                <tr key={s.name} className="hover:bg-slate-800/30">
                  <td className="py-3.5 font-bold text-white">{s.name}</td>
                  <td className="py-3.5 text-slate-300 max-w-xs">{s.role}</td>
                  <td className="py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.importance === 'Required'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : s.importance === 'Recommended'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {s.importance}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                      {['ONLINE', 'CONNECTED', 'ACTIVE', 'CLIENT_SDK_READY', 'CONFIGURED', 'AVAILABLE'].includes(s.status) ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      )}
                      <span className="text-white">{s.status}</span>
                    </span>
                  </td>
                  <td className="py-3.5 text-[11px] text-slate-400">{s.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
