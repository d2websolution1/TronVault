import React, { useState } from 'react';
import {
  Layers,
  Mail,
  Lock,
  User,
  ArrowLeft,
  UserPlus,
  LogIn,
  ShieldCheck,
  Key,
  Copy,
  Check,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { registerUser, loginUser, setAuthToken } from '../services/api';

export default function AuthView({
  initialMode = 'register',
  onBackToSite,
  onAuthSuccess
}) {
  const [mode, setMode] = useState(initialMode); // 'register' | 'login'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registeredBundle, setRegisteredBundle] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'register') {
      if (form.password !== form.confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      if (form.password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await registerUser({
          name: form.name,
          email: form.email,
          password: form.password
        });
        setAuthToken(res.data.token);
        setRegisteredBundle(res.data);
      } else {
        const res = await loginUser({
          email: form.email,
          password: form.password
        });
        setAuthToken(res.data.token);
        onAuthSuccess(res.data.user);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setMode('login');
    setErrorMsg('');
    setForm({
      ...form,
      email: 'admin@tronvault.io',
      password: 'Admin@123'
    });
  };

  // Post-registration wallet backup screen
  if (registeredBundle) {
    const { user, wallet } = registeredBundle;
    return (
      <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex items-center justify-center p-4">
        <div className="w-full max-w-lg p-7 rounded-3xl bg-gray-900/80 border border-gray-800 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Welcome, {user.name}!</h2>
              <p className="text-xs text-gray-400">Your account &amp; personal TRC-20 USDT wallet are ready.</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gray-950 border border-gray-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span className="font-semibold uppercase">Your TRC-20 Deposit Address</span>
              <button
                onClick={() => copyText(wallet.address, 'addr')}
                className="text-gray-300 hover:text-white flex items-center gap-1"
              >
                {copiedKey === 'addr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'addr' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="font-mono text-xs text-emerald-400 break-all select-all">{wallet.address}</div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-amber-400 font-bold">
              <span className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5" />
                <span>ONE-TIME PRIVATE KEY BACKUP</span>
              </span>
              <button
                onClick={() => copyText(wallet.privateKey, 'pk')}
                className="text-amber-300 hover:text-white flex items-center gap-1 font-normal"
              >
                {copiedKey === 'pk' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'pk' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="font-mono text-xs text-amber-200 break-all select-all bg-gray-950/80 p-2.5 rounded-xl border border-amber-500/20">
              {wallet.privateKey}
            </div>
            <p className="text-[11px] text-amber-300/80">
              Save this key securely offline. We will not display it again after you enter your dashboard.
            </p>
          </div>

          <button
            onClick={() => onAuthSuccess(user)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-sm font-bold shadow-lg shadow-red-600/25 flex items-center justify-center gap-2 transition-all"
          >
            <span>Enter My Wallet Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute -top-24 left-1/3 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Back button */}
        <button
          onClick={onBackToSite}
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to TRONVault Website</span>
        </button>

        <div className="p-7 rounded-3xl bg-gray-900/80 border border-gray-800 shadow-2xl backdrop-blur-md">
          {/* Brand Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-red-600/20">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">TRONVault Account</h1>
              <p className="text-xs text-gray-400">TRC-20 USDT User &amp; Admin Access</p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-950 border border-gray-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'register'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'login'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {mode === 'register' && (
              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Prince Kumar"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-gray-300 font-medium mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 font-medium mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold shadow-lg shadow-red-600/20 transition-all disabled:opacity-50"
            >
              {loading
                ? mode === 'register'
                  ? 'Creating Account & Wallet...'
                  : 'Signing In...'
                : mode === 'register'
                ? 'Create Account & Generate Wallet'
                : 'Sign In to Portal'}
            </button>
          </form>

          {/* Admin Quick Fill Helper */}
          <div className="mt-5 pt-4 border-t border-gray-800 flex items-center justify-between text-[11px]">
            <span className="text-gray-500 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Testing Admin Panel?</span>
            </span>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="text-red-400 hover:text-red-300 font-semibold"
            >
              Fill Demo Admin Credentials
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
