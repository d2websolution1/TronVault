import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Shield,
  User as UserIcon,
  RefreshCw,
  Copy,
  Check,
  Wallet
} from 'lucide-react';
import { getRegisteredUsers } from '../services/api';

export default function UsersAdminView() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedAddr, setCopiedAddr] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await getRegisteredUsers();
      setUsers(res.data || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to load registered users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const copyAddr = (addr) => {
    if (!addr) return;
    navigator.clipboard.writeText(addr);
    setCopiedAddr(addr);
    setTimeout(() => setCopiedAddr(null), 2000);
  };

  const filtered = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.walletAddress?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-red-500" />
            <span>Registered Users Directory</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Monitor registered accounts, provisioned TRC-20 deposit wallets, and user portfolio balances.
          </p>
        </div>

        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-semibold border border-gray-700 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-400' : ''}`} />
          <span>Refresh Users ({users.length})</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search users by name, email, or TRON wallet address..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-900/60 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
        />
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Users Table */}
      <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 font-semibold">
                <th className="pb-3">User</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Primary TRC-20 Wallet</th>
                <th className="pb-3">Wallets</th>
                <th className="pb-3">Total USDT</th>
                <th className="pb-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    Loading registered users...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    No registered users match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u._id || u.email} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-3.5">
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-[11px] text-gray-400">{u.email}</div>
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === 'admin'
                            ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                            : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                        }`}
                      >
                        {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <UserIcon className="w-3 h-3" />}
                        <span className="uppercase">{u.role}</span>
                      </span>
                    </td>
                    <td className="py-3.5 font-mono text-[11px] text-gray-300">
                      {u.walletAddress ? (
                        <div className="flex items-center gap-1.5">
                          <span>
                            {u.walletAddress.substring(0, 8)}...{u.walletAddress.substring(u.walletAddress.length - 6)}
                          </span>
                          <button
                            onClick={() => copyAddr(u.walletAddress)}
                            className="text-gray-500 hover:text-white"
                            title="Copy address"
                          >
                            {copiedAddr === u.walletAddress ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-500">None</span>
                      )}
                    </td>
                    <td className="py-3.5">
                      <span className="inline-flex items-center gap-1 text-gray-300 font-mono">
                        <Wallet className="w-3 h-3 text-gray-500" />
                        {u.walletCount ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 font-bold text-emerald-400">
                      ${Number(u.totalUSDT || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-[11px] text-gray-400">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-'}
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
