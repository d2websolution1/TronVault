import React, { useState } from 'react';
import {
  Shield,
  Lock,
  UserCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  LogIn,
  Layers,
  AlertTriangle
} from 'lucide-react';
import { loginUser, setAuthToken } from '../services/api';

export default function AdminLoginView({
  onBackToSite,
  onGoToUserAuth,
  onAdminLoginSuccess
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await loginUser({
        identifier: identifier.trim(),
        password,
        requireAdminRole: true
      });
      setAuthToken(res.data.token);
      onAdminLoginSuccess(res.data.user);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          'Admin authentication failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-red-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Website</span>
          </button>

          <button
            onClick={onGoToUserAuth}
            className="text-xs font-medium text-gray-400 hover:text-red-400 transition-colors"
          >
            User Portal Login &rarr;
          </button>
        </div>

        <div className="p-7 rounded-3xl bg-gray-900/85 border border-red-500/25 shadow-2xl shadow-red-950/30 backdrop-blur-md">
          {/* Header */}
          <div className="flex items-center gap-3.5 mb-6 pb-5 border-b border-gray-800">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-red-600/30 shrink-0">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white">Admin Suite Login</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/15 text-red-400 border border-red-500/30 uppercase">
                  Restricted
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                TRONVault TRC-20 Custody &amp; Platform Operations
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-300 font-semibold mb-1.5">
                Admin Username or Email
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="admin or admin@tronvault.io"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 font-semibold mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter administrator password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-10 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-red-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-300"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold shadow-lg shadow-red-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Verifying Admin Session...' : 'Sign In to Admin Suite'}</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-gray-800 flex items-center justify-between text-[11px] text-gray-500">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-red-500" />
              <span>Role-verified admin access</span>
            </span>
            <span className="font-mono text-gray-600">/admin</span>
          </div>
        </div>
      </div>
    </div>
  );
}
