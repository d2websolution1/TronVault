import React, { useState, useEffect } from 'react';
import {
  User,
  Shield,
  Lock,
  Save,
  CheckCircle2,
  KeyRound,
  Bell
} from 'lucide-react';
import { updateProfile, changePassword, getMyAuditLogs } from '../services/api';

export default function UserProfileView({
  currentUser,
  wallets,
  onUserUpdated
}) {
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    walletAddress: currentUser?.walletAddress || '',
    loginAlertsEnabled: currentUser?.loginAlertsEnabled ?? true,
    twoFactorEnabled: currentUser?.twoFactorEnabled ?? false
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [myLogs, setMyLogs] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    getMyAuditLogs()
      .then((res) => setMyLogs(res.data || []))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const res = await updateProfile(profileForm);
      if (res.data) onUserUpdated(res.data);
      setProfileMsg({ type: 'success', text: 'Profile and security preferences saved!' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPw(true);
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwMsg({ type: 'success', text: 'Password updated successfully!' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{currentUser?.name}</h2>
            <p className="text-xs text-gray-400">
              {currentUser?.email} &bull; <span className="uppercase text-cyan-400 font-semibold">{currentUser?.role}</span>
            </p>
          </div>
        </div>
        <div className="text-xs text-gray-500">
          Member since {currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : 'Today'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile & Security Preferences */}
        <form onSubmit={handleSaveProfile} className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span>Profile &amp; Security Settings</span>
          </h3>

          {profileMsg.text && (
            <div
              className={`p-3 rounded-xl border ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <div>
            <label className="block text-gray-400 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-gray-400 mb-1.5">Phone / SMS Alerts Number (Optional)</label>
            <input
              type="text"
              placeholder="+91 ..."
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-gray-400 mb-1.5">Primary Receiving Wallet</label>
            <select
              value={profileForm.walletAddress}
              onChange={(e) => setProfileForm({ ...profileForm, walletAddress: e.target.value })}
              className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
            >
              {wallets.map((w) => (
                <option key={w.address} value={w.address}>
                  {w.label} ({w.address.substring(0, 8)}...)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-gray-800">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-2 text-gray-300">
                <Bell className="w-3.5 h-3.5 text-cyan-400" />
                <span>Login &amp; Transaction Alerts</span>
              </span>
              <input
                type="checkbox"
                checked={profileForm.loginAlertsEnabled}
                onChange={(e) => setProfileForm({ ...profileForm, loginAlertsEnabled: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-2 text-gray-300">
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                <span>Require 2FA / OTP Confirmation</span>
              </span>
              <input
                type="checkbox"
                checked={profileForm.twoFactorEnabled}
                onChange={(e) => setProfileForm({ ...profileForm, twoFactorEnabled: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-3 rounded-full bg-white text-gray-950 hover:bg-gray-200 font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? 'Saving...' : 'Save Profile Settings'}</span>
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="p-6 rounded-3xl bg-[#070B12] border border-gray-800 space-y-4 text-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-cyan-400" />
              <span>Change Account Password</span>
            </h3>

            {pwMsg.text && (
              <div
                className={`p-3 rounded-xl border ${
                  pwMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {pwMsg.text}
              </div>
            )}

            <div>
              <label className="block text-gray-400 mb-1.5">Current Password</label>
              <input
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-1.5">New Password (Min 6 chars)</label>
              <input
                type="password"
                required
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-gray-400 mb-1.5">Confirm New Password</label>
              <input
                type="password"
                required
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full bg-[#0D121D] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="w-full py-3 rounded-full border border-gray-700 hover:border-cyan-400 text-white font-bold transition-all disabled:opacity-50"
          >
            {savingPw ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Personal Security Activity */}
      <div className="p-6 rounded-3xl bg-[#070B12] border border-gray-800">
        <h3 className="text-sm font-bold text-white mb-4">Recent Security &amp; Account Activity</h3>
        <div className="space-y-2.5 text-xs">
          {myLogs.length === 0 ? (
            <div className="text-gray-500">No recent security logs yet.</div>
          ) : (
            myLogs.slice(0, 8).map((log) => (
              <div
                key={log._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[#0D121D] border border-gray-800/80"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-mono font-semibold text-white">{log.action}</div>
                    <div className="text-[11px] text-gray-400">{log.details}</div>
                  </div>
                </div>
                <div className="text-[11px] text-gray-500">
                  {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
