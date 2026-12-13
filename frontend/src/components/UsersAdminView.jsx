import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Shield,
  User as UserIcon,
  RefreshCw,
  Copy,
  Check,
  Wallet,
  Ban,
  CheckCircle2,
  Send
} from 'lucide-react';
import { getRegisteredUsers, updateUserByAdmin } from '../services/api';

export default function UsersAdminView({ onSendToUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [copiedAddr, setCopiedAddr] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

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

  const handleToggleActive = async (user) => {
    setUpdatingId(user._id);
    setErrorMsg('');
    try {
      await updateUserByAdmin(user._id, { isActive: user.isActive === false });
      await loadUsers();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleRole = async (user) => {
    const nextRole = user.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Change role of ${user.email} to ${nextRole.toUpperCase()}?`)) return;
    setUpdatingId(user._id);
    setErrorMsg('');
    try {
      await updateUserByAdmin(user._id, { role: nextRole });
      await loadUsers();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    const matchesQuery =
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.walletAddress?.toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role?.toUpperCase() === roleFilter;
    return matchesQuery && matchesRole;
  });

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span>User Management &amp; Accounts</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage registered accounts, roles, account status, connected TRON addresses, and USDT balances.
          </p>
        </div>

        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
          <span>Refresh Users ({users.length})</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search users by name, email, or TRON wallet address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#131B2E] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[#131B2E] border border-slate-800 rounded-xl p-1">
          {['ALL', 'USER', 'ADMIN'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                roleFilter === r ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className="p-5 rounded-2xl bg-[#131B2E] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                <th className="pb-3">User</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Connected Wallet</th>
                <th className="pb-3">Wallets</th>
                <th className="pb-3">Total USDT</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">
                    Loading registered users...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">
                    No registered users match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const active = u.isActive !== false;
                  return (
                    <tr key={u._id || u.email} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5">
                        <div className="font-semibold text-white">{u.name}</div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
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
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            active ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {active ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                          <span>{active ? 'Active' : 'Suspended'}</span>
                        </span>
                      </td>
                      <td className="py-3.5 font-mono text-[11px] text-slate-300">
                        {u.walletAddress ? (
                          <div className="flex items-center gap-1.5">
                            <span>
                              {u.walletAddress.substring(0, 7)}...{u.walletAddress.substring(u.walletAddress.length - 5)}
                            </span>
                            <button
                              onClick={() => copyAddr(u.walletAddress)}
                              className="text-slate-500 hover:text-white"
                            >
                              {copiedAddr === u.walletAddress ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-500">None</span>
                        )}
                      </td>
                      <td className="py-3.5">
                        <span className="inline-flex items-center gap-1 text-slate-300 font-mono">
                          <Wallet className="w-3 h-3 text-slate-500" />
                          {u.walletCount ?? 0}
                        </span>
                      </td>
                      <td className="py-3.5 font-bold text-emerald-400">
                        ${Number(u.totalUSDT || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                        {u.walletAddress && onSendToUser && (
                          <button
                            onClick={() => onSendToUser(u.walletAddress)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors"
                          >
                            <Send className="w-3 h-3" />
                            <span>Send USDT</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleRole(u)}
                          disabled={updatingId === u._id}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium disabled:opacity-50"
                        >
                          {u.role === 'admin' ? 'Make User' : 'Make Admin'}
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          disabled={updatingId === u._id}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium disabled:opacity-50 ${
                            active
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
                          }`}
                        >
                          {active ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
