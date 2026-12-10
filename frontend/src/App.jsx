import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import WalletManagerView from './components/WalletManagerView';
import TransferView from './components/TransferView';
import TransactionHistoryView from './components/TransactionHistoryView';
import SimulatorView from './components/SimulatorView';
import SettingsView from './components/SettingsView';

import {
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

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [wallets, setWallets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // TronLink state
  const [tronLinkState, setTronLinkState] = useState({
    connected: false,
    address: '',
    balanceTRX: '0.00'
  });

  // Fetch all initial data
  const loadData = async () => {
    try {
      const [dashRes, walletsRes, txRes] = await Promise.all([
        getDashboardStats().catch(() => null),
        getWallets().catch(() => ({ data: [] })),
        getTransactions({ limit: 50 }).catch(() => ({ data: [] }))
      ]);

      if (dashRes?.data) setDashboardData(dashRes.data);
      if (walletsRes?.data) setWallets(walletsRes.data);
      if (txRes?.data) setTransactions(txRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoadingInitial(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000); // 20s auto refresh
    return () => clearInterval(interval);
  }, []);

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
      alert(err.message);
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
      alert(err.message);
    }
  };

  // Switch network
  const handleSwitchNetwork = async (net) => {
    try {
      await switchNetwork(net);
      await loadData();
    } catch (err) {
      alert(err.message);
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
      alert(err.message);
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
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col font-sans">
      {/* Navbar */}
      <Navbar
        systemInfo={dashboardData?.system}
        tronLinkState={tronLinkState}
        onConnectTronLink={handleConnectTronLink}
        onSyncAll={handleSyncAll}
        onSwitchNetwork={handleSwitchNetwork}
        isSyncing={isSyncing}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          systemInfo={dashboardData?.system}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {loadingInitial ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3 text-gray-400">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
              <div className="text-xs font-mono">Loading TRON TRC-20 Admin System...</div>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  dashboardData={dashboardData}
                  onNavigate={setActiveTab}
                  onQuickSimulateDeposit={handleQuickSimulateDeposit}
                  onQuickFaucet={handleQuickFaucet}
                />
              )}

              {activeTab === 'wallets' && (
                <WalletManagerView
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

              {activeTab === 'settings' && (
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
