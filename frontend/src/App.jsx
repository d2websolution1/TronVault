import React, { useState, useEffect, useCallback } from 'react';
import LandingPage from './components/LandingPage';
import AuthView from './components/AuthView';
import AdminLoginView from './components/AdminLoginView';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Admin Views
import AdminDashboardView from './components/AdminDashboardView';
import AdminRequestsView from './components/AdminRequestsView';
import UsersAdminView from './components/UsersAdminView';
import ApiMonitorView from './components/ApiMonitorView';
import AuditLogsView from './components/AuditLogsView';
import SimulatorView from './components/SimulatorView';
import SettingsView from './components/SettingsView';
import AddFundsModal from './components/AddFundsModal';

// User Views
import UserDashboardView from './components/UserDashboardView';
import ConnectWalletView from './components/ConnectWalletView';
import ReceiveUsdtView from './components/ReceiveUsdtView';
import RequestUsdtView from './components/RequestUsdtView';
import UserProfileView from './components/UserProfileView';

// Shared Views
import WalletManagerView from './components/WalletManagerView';
import TransferView from './components/TransferView';
import TransactionHistoryView from './components/TransactionHistoryView';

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
  simulateFaucet,
  createFundRequest
} from './services/api';
import { connectTronLink, subscribeTronLinkEvents } from './services/tronlink';

const getInitialViewFromPath = () => {
  if (typeof window === 'undefined') return 'website';
  const p = window.location.pathname.toLowerCase();
  if (p === '/admin' || p.startsWith('/admin/')) return 'admin-login';
  if (p === '/login' || p === '/register') return 'auth';
  return 'website';
};

export default function App() {
  const [viewMode, setViewMode] = useState(getInitialViewFromPath);
  const [authInitialMode, setAuthInitialMode] = useState(() =>
    typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/login'
      ? 'login'
      : 'register'
  );
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [preselectedRecipient, setPreselectedRecipient] = useState('');
  const [selectedRange, setSelectedRange] = useState('30d');
  const [dashboardData, setDashboardData] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [userNotice, setUserNotice] = useState('');
  const [showAddFundsModal, setShowAddFundsModal] = useState(false);

  // TronLink state
  const [tronLinkState, setTronLinkState] = useState({
    connected: false,
    address: '',
    balanceTRX: '0.00',
    balanceUSDT: '0.00'
  });

  // Load portal data (only when authenticated)
  const loadData = useCallback(async (rangeOverride = null) => {
    if (!getStoredToken()) return;
    const rangeToUse = rangeOverride || selectedRange;
    try {
      const [dashRes, walletsRes, txRes] = await Promise.all([
        getDashboardStats(rangeToUse).catch((err) => {
          if (err.response?.status === 401) throw err;
          return null;
        }),
        getWallets().catch(() => ({ data: [] })),
        getTransactions({ limit: 100 }).catch(() => ({ data: [] }))
      ]);

      if (dashRes?.data) setDashboardData(dashRes.data);
      if (walletsRes?.data) setWallets(walletsRes.data);
      if (txRes?.data) setTransactions(txRes.data);
    } catch (err) {
      if (err.response?.status === 401) {
        setAuthToken(null);
        setCurrentUser(null);
        const isAdminPath = typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/admin');
        setViewMode(isAdminPath ? 'admin-login' : 'auth');
      } else {
        console.error('Failed to load portal data:', err);
      }
    } finally {
      setLoadingInitial(false);
    }
  }, [selectedRange]);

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
    const interval = setInterval(() => loadData(), 20000);
    return () => clearInterval(interval);
  }, [currentUser, viewMode, loadData]);

  // Subscribe to TronLink account/chain changes
  useEffect(() => {
    const unsub = subscribeTronLinkEvents(
      () => {
        if (tronLinkState.connected) {
          connectTronLink(dashboardData?.system?.usdtContract)
            .then(setTronLinkState)
            .catch(() => {});
        }
      },
      () => {
        if (tronLinkState.connected) {
          connectTronLink(dashboardData?.system?.usdtContract)
            .then(setTronLinkState)
            .catch(() => {});
        }
      }
    );
    return unsub;
  }, [tronLinkState.connected, dashboardData?.system?.usdtContract]);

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
      const res = await connectTronLink(dashboardData?.system?.usdtContract);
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

  // Quick actions (Users submit Fund Request for Admin approval; Admins can simulate directly)
  const handleQuickSimulateDeposit = async (targetAddr = null) => {
    const addr = targetAddr || wallets[0]?.address;
    if (!addr) return alert('No wallet available');
    try {
      if (currentUser?.role === 'admin') {
        await simulateDeposit({ targetAddress: addr, amount: 1000 });
      } else {
        await createFundRequest({
          requestType: 'TOPUP_REQUEST',
          targetAddress: addr,
          amount: 1000,
          note: '1,000 USDT Deposit Request from Receive Page'
        });
        setUserNotice('1,000 USDT request sent to Admin! Balance will update after Admin approval.');
        setTimeout(() => setUserNotice(''), 6000);
      }
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleQuickFaucet = async () => {
    if (wallets.length === 0) return alert('No wallet available');
    try {
      if (currentUser?.role === 'admin') {
        await simulateFaucet({
          targetAddress: wallets[0].address,
          amountUSDT: 5000,
          amountTRX: 200
        });
      } else {
        await createFundRequest({
          requestType: 'TOPUP_REQUEST',
          targetAddress: wallets[0].address,
          amount: 5000,
          note: 'Quick 5,000 USDT Request from User Dashboard'
        });
        setUserNotice('5,000 USDT request sent to Admin! Balance will be added once Admin approves.');
        setTimeout(() => setUserNotice(''), 6000);
      }
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleChangeRange = (nextRange) => {
    setSelectedRange(nextRange);
    loadData(nextRange);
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
  const mobileTabs = isAdmin
    ? [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'requests', label: 'Requests' },
        { id: 'users', label: 'Users' },
        { id: 'wallets', label: 'Wallets' },
        { id: 'transactions', label: 'TXIDs' },
        { id: 'transfers', label: 'Send' },
        { id: 'simulator', label: 'Sim' },
        { id: 'monitor', label: 'Monitor' },
        { id: 'audit', label: 'Audit' },
        { id: 'settings', label: 'Config' }
      ]
    : [
        { id: 'dashboard', label: 'Overview' },
        { id: 'connect', label: 'Connect' },
        { id: 'receive', label: 'Receive' },
        { id: 'request', label: 'Request' },
        { id: 'transfers', label: 'Send' },
        { id: 'transactions', label: 'History' },
        { id: 'wallets', label: 'Wallets' },
        { id: 'profile', label: 'Profile' }
      ];

  return (
    <div className={`min-h-screen text-gray-100 flex flex-col font-sans ${isAdmin ? 'bg-[#0A0E17]' : 'bg-[#05070C]'}`}>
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
      <div className="md:hidden border-b border-gray-800 bg-[#070B12] px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {mobileTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === t.id
                ? isAdmin
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-950 font-bold'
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
            onLogout={handleLogout}
          />
        </div>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {loadingInitial ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-gray-400">
              <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              <div className="text-xs font-mono">Loading {isAdmin ? 'TRONBackOffice Suite' : 'TRON User Wallet'}...</div>
            </div>
          ) : (
            <>
              {/* Dashboard (Role-differentiated UI!) */}
              {activeTab === 'dashboard' &&
                (isAdmin ? (
                  <AdminDashboardView
                    dashboardData={dashboardData}
                    selectedRange={selectedRange}
                    onChangeRange={handleChangeRange}
                    onRefresh={() => loadData()}
                    isRefreshing={isSyncing}
                    onNavigate={setActiveTab}
                    onOpenAddFunds={() => setShowAddFundsModal(true)}
                  />
                ) : (
                  <UserDashboardView
                    currentUser={currentUser}
                    dashboardData={dashboardData}
                    wallets={wallets}
                    tronLinkState={tronLinkState}
                    userNotice={userNotice}
                    onNavigate={setActiveTab}
                    onQuickFaucet={handleQuickFaucet}
                    onSyncAll={handleSyncAll}
                    isSyncing={isSyncing}
                  />
                ))}

              {/* User-specific pages */}
              {activeTab === 'connect' && !isAdmin && (
                <ConnectWalletView
                  tronLinkState={tronLinkState}
                  onConnectTronLink={handleConnectTronLink}
                  onImportWallet={handleImportWallet}
                  wallets={wallets}
                  systemInfo={dashboardData?.system}
                />
              )}

              {activeTab === 'receive' && !isAdmin && (
                <ReceiveUsdtView
                  wallets={wallets}
                  systemInfo={dashboardData?.system}
                  onSyncWallet={handleSyncWallet}
                  onSimulateDeposit={handleQuickSimulateDeposit}
                  onRefreshAll={() => loadData()}
                />
              )}

              {activeTab === 'request' && !isAdmin && (
                <RequestUsdtView
                  wallets={wallets}
                  systemInfo={dashboardData?.system}
                  onRefreshAll={() => loadData()}
                />
              )}

              {activeTab === 'profile' && !isAdmin && (
                <UserProfileView
                  currentUser={currentUser}
                  wallets={wallets}
                  onUserUpdated={(updated) => setCurrentUser(updated)}
                />
              )}

              {/* Shared pages */}
              {activeTab === 'wallets' && (
                <WalletManagerView
                  currentUser={currentUser}
                  wallets={wallets}
                  onGenerateWallet={handleGenerateWallet}
                  onImportWallet={handleImportWallet}
                  onSyncWallet={handleSyncWallet}
                  onSyncAll={handleSyncAll}
                  onDeleteWallet={handleDeleteWallet}
                  onOpenAddFunds={isAdmin ? () => setShowAddFundsModal(true) : null}
                  isSyncing={isSyncing}
                  systemInfo={dashboardData?.system}
                />
              )}

              {activeTab === 'transfers' && (
                <TransferView
                  currentUser={currentUser}
                  wallets={wallets}
                  systemInfo={dashboardData?.system}
                  tronLinkState={tronLinkState}
                  preselectedRecipient={preselectedRecipient}
                  onOpenAddFunds={isAdmin ? () => setShowAddFundsModal(true) : null}
                  onRefreshAll={() => loadData()}
                />
              )}

              {activeTab === 'transactions' && (
                <TransactionHistoryView
                  transactions={transactions}
                  systemInfo={dashboardData?.system}
                  onRefresh={() => loadData()}
                />
              )}

              {/* Admin-only pages */}
              {activeTab === 'requests' && isAdmin && (
                <AdminRequestsView
                  systemInfo={dashboardData?.system}
                  tronLinkState={tronLinkState}
                  onRefreshAll={() => loadData()}
                />
              )}

              {activeTab === 'users' && isAdmin && (
                <UsersAdminView
                  onSendToUser={(addr) => {
                    setPreselectedRecipient(addr);
                    setActiveTab('transfers');
                  }}
                />
              )}

              {activeTab === 'simulator' && isAdmin && (
                <SimulatorView wallets={wallets} onRefreshAll={() => loadData()} />
              )}

              {activeTab === 'monitor' && isAdmin && <ApiMonitorView />}

              {activeTab === 'audit' && isAdmin && <AuditLogsView />}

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

      {showAddFundsModal && isAdmin && (
        <AddFundsModal
          wallets={wallets}
          onClose={() => setShowAddFundsModal(false)}
          onSuccess={async () => {
            await loadData();
          }}
        />
      )}
    </div>
  );
}
