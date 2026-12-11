import React, { useState, useEffect, useCallback } from 'react';
import LandingPage from './components/LandingPage';
import AuthView from './components/AuthView';
import AdminLoginView from './components/AdminLoginView';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import WalletManagerView from './components/WalletManagerView';
import TransferView from './components/TransferView';
import TransactionHistoryView from './components/TransactionHistoryView';
import SimulatorView from './components/SimulatorView';
import SettingsView from './components/SettingsView';
import UsersAdminView from './components/UsersAdminView';

import {
  getStoredToken,
  setAuthToken,
  getMe,
  getDashboardStats,
  getWallets,
  generateWallet,
  importWallet,
  syncWallet,
  syncAllWallets,
  deleteWallet,
  getTransactions,
  switchNetwork,
  simulateDeposit,
  simulateFaucet
} from './services/api';
import { connectTronLink } from './services/tronlink';

const getInitialViewFromPath = () => {
  if (typeof window === 'undefined') return 'website';
  const p = window.location.pathname.toLowerCase();
  if (p === '/admin' || p.startsWith('/admin/')) return 'admin-login';
  if (p === '/login' || p === '/register') return 'auth';
  return 'website';
};

export default function App() {
  const [viewMode, setViewMode] = useState(getInitialViewFromPath); // 'website' | 'auth' | 'admin-login' | 'portal'
  const [authInitialMode, setAuthInitialMode] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/login'
      ? 'login'
      : 'register'
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(false);

  // TronLink state
  const [tronLinkState, setTronLinkState] = useState({
    connected: false,
    address: '',
    balanceTRX: '0.00'
  });

  // Load portal data (only when authenticated)
  const loadData = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [dashRes, walletsRes, txRes] = await Promise.all([
        getDashboardStats().catch((err) => {
          if (err.response?.status === 401) throw err;
          return null;
        }),
        getWallets().catch(() => ({ data: [] })),
        getTransactions({ limit: 50 }).catch(() => ({ data: [] }))
      ]);

      if (dashRes?.data) setDashboardData(dashRes.data);
      if (walletsRes?.data) setWallets(walletsRes.data);
      if (txRes?.data) setTransactions(txRes.data);
    } catch (err) {
      if (err.response?.status === 401) {
        setAuthToken(null);
        setCurrentUser(null);
        setViewMode('auth');
      } else {
        console.error('Failed to load portal data:', err);
      }
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  // Restore existing session on initial load
  useEffect(() => {
    const restoreSession = async () => {
      const token = getStoredToken();
      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {
        const res = await getMe();
        if (res?.data?.user) {
          setCurrentUser(res.data.user);
          setViewMode('portal');
          setLoadingInitial(true);
        } else {
          setAuthToken(null);
        }
      } catch {
        setAuthToken(null);
      } finally {
        setCheckingSession(false);
      }
    };

    restoreSession();
  }, []);

  // Poll portal data while inside authenticated portal
  useEffect(() => {
    if (!currentUser || viewMode !== 'portal') return;
    loadData();
    const interval = setInterval(loadData, 20000);
    return () => clearInterval(interval);
  }, [currentUser, viewMode, loadData]);

  const navigateView = useCallback((nextView, path = '/') => {
    setViewMode(nextView);
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setViewMode(getInitialViewFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenAuth = (mode = 'register') => {
    setAuthInitialMode(mode);
    navigateView('auth', mode === 'login' ? '/login' : '/register');
  };

  const handleOpenAdminLogin = () => {
    if (currentUser?.role === 'admin') {
      setActiveTab('dashboard');
      setLoadingInitial(true);
      navigateView('portal', '/admin');
      return;
    }
    navigateView('admin-login', '/admin');
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
    setLoadingInitial(true);
    navigateView('portal', user?.role === 'admin' ? '/admin' : '/');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setDashboardData(null);
    setWallets([]);
    setTransactions([]);
    setActiveTab('dashboard');
    navigateView('website', '/');
  };

  // Connect TronLink handler
  const handleConnectTronLink = async () => {
    try {
      const res = await connectTronLink();
      setTronLinkState(res);
    } catch (err) {
      alert(err.message);
    }
  };

  // Sync all balances
  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      await syncAllWallets();
      await loadData();
    } catch (err) {
      console.error('Sync error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Sync single wallet
  const handleSyncWallet = async (address) => {
    try {
      await syncWallet(address);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Generate wallet
  const handleGenerateWallet = async (form) => {
    const res = await generateWallet(form);
    await loadData();
    return res;
  };

  // Import wallet
  const handleImportWallet = async (form) => {
    const res = await importWallet(form);
    await loadData();
    return res;
  };

  // Delete wallet
  const handleDeleteWallet = async (address) => {
    if (!window.confirm(`Remove wallet ${address} from monitoring?`)) return;
    try {
      await deleteWallet(address);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Switch network (Admin only)
  const handleSwitchNetwork = async (net) => {
    try {
      await switchNetwork(net);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  // Quick actions from dashboard
  const handleQuickSimulateDeposit = async () => {
    if (wallets.length === 0) return alert('No wallet available');
    try {
      await simulateDeposit({
        targetAddress: wallets[0].address,
        amount: 1000
      });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleQuickFaucet = async () => {
    if (wallets.length === 0) return alert('No wallet available');
    try {
      await simulateFaucet({
        targetAddress: wallets[0].address,
        amountUSDT: 5000,
        amountTRX: 200
      });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex flex-col items-center justify-center gap-3 text-gray-400">
        <div className="w-9 h-9 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-xs font-mono">Initializing TRONVault...</div>
      </div>
    );
  }

  if (viewMode === 'admin-login' && currentUser?.role !== 'admin') {
    return (
      <AdminLoginView
        onBackToSite={() => navigateView('website', '/')}
        onGoToUserAuth={() => handleOpenAuth('login')}
        onAdminLoginSuccess={handleAuthSuccess}
      />
    );
  }

  if (viewMode === 'website' || (!currentUser && viewMode !== 'auth')) {
    return (
      <LandingPage
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onOpenAdminLogin={handleOpenAdminLogin}
        onEnterPortal={() => {
          setLoadingInitial(true);
          navigateView('portal', currentUser?.role === 'admin' ? '/admin' : '/');
        }}
      />
    );
  }

  if (viewMode === 'auth' && !currentUser) {
    return (
      <AuthView
        initialMode={authInitialMode}
        onBackToSite={() => navigateView('website', '/')}
        onOpenAdminLogin={handleOpenAdminLogin}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  const isAdmin = currentUser?.role === 'admin';
  const mobileTabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'wallets', label: 'Wallets' },
    { id: 'transfers', label: 'Send' },
    { id: 'transactions', label: 'History' },
    { id: 'simulator', label: 'Simulator' },
    ...(isAdmin ? [{ id: 'users', label: 'Users' }, { id: 'settings', label: 'Config' }] : [])
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col font-sans">
      {/* Navbar */}
      <Navbar
        currentUser={currentUser}
        systemInfo={dashboardData?.system}
        tronLinkState={tronLinkState}
        onConnectTronLink={handleConnectTronLink}
        onSyncAll={handleSyncAll}
        onSwitchNetwork={handleSwitchNetwork}
        onGoToWebsite={() => navigateView('website', '/')}
        onLogout={handleLogout}
        isSyncing={isSyncing}
      />

      {/* Mobile horizontal tab bar */}
      <div className="md:hidden border-b border-gray-800 bg-[#0B0F19] px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {mobileTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === t.id
                ? 'bg-red-600 text-white'
                : 'bg-gray-900 text-gray-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            systemInfo={dashboardData?.system}
            currentUser={currentUser}
          />
        </div>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {loadingInitial ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-gray-400">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              <div className="text-xs font-mono">Loading {isAdmin ? 'Admin Suite' : 'User Wallet'}...</div>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  currentUser={currentUser}
                  dashboardData={dashboardData}
                  onNavigate={setActiveTab}
                  onQuickSimulateDeposit={handleQuickSimulateDeposit}
                  onQuickFaucet={handleQuickFaucet}
                />
              )}

              {activeTab === 'wallets' && (
                <WalletManagerView
                  currentUser={currentUser}
                  wallets={wallets}
                  onGenerateWallet={handleGenerateWallet}
                  onImportWallet={handleImportWallet}
                  onSyncWallet={handleSyncWallet}
                  onSyncAll={handleSyncAll}
                  onDeleteWallet={handleDeleteWallet}
                  isSyncing={isSyncing}
                  systemInfo={dashboardData?.system}
                />
              )}

              {activeTab === 'transfers' && (
                <TransferView
                  wallets={wallets}
                  systemInfo={dashboardData?.system}
                  tronLinkState={tronLinkState}
                  onRefreshAll={loadData}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionHistoryView
                  transactions={transactions}
                  systemInfo={dashboardData?.system}
                  onRefresh={loadData}
                />
              )}

              {activeTab === 'simulator' && (
                <SimulatorView
                  wallets={wallets}
                  onRefreshAll={loadData}
                />
              )}

              {activeTab === 'users' && isAdmin && <UsersAdminView />}

              {activeTab === 'settings' && isAdmin && (
                <SettingsView
                  systemInfo={dashboardData?.system}
                  onSwitchNetwork={handleSwitchNetwork}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
