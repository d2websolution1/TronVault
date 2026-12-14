const { userRepo, walletRepo, transactionRepo, auditRepo, requestRepo, isMongoAvailable } = require('../utils/dataStore');
const { getNetworkConfig, currentNetworkKey } = require('../config/tron');
const { getDBStatus } = require('../config/db');
const { getChainHealthSnapshot, generateTronWallet } = require('../utils/tronWebHelper');

const getRangeBounds = (rangeKey = '30d') => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (rangeKey) {
    case 'today':
      return { start: startOfToday, end: now, days: 1 };
    case 'yesterday': {
      const yStart = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
      return { start: yStart, end: startOfToday, days: 1 };
    }
    case '7d':
      return { start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), end: now, days: 7 };
    case 'mtd':
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now, days: Math.max(1, now.getDate()) };
    case 'all':
      return { start: new Date(0), end: now, days: 14 };
    case '30d':
    default:
      return { start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), end: now, days: 14 };
  }
};

// GET /api/admin/dashboard - Aggregated metrics and analytics (role-scoped + time-range aware)
const getDashboardStats = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const rangeKey = req.query.range || '30d';
    const { start, end, days } = getRangeBounds(rangeKey);

    const wallets = await walletRepo.getAll(isAdmin ? {} : { ownerId: req.user.id });
    const walletAddresses = wallets.map((w) => w.address);

    const { transactions } = await transactionRepo.getAll(
      isAdmin
        ? { limit: 1000 }
        : { limit: 1000, ownerId: req.user.id, walletAddresses }
    );

    const allUsers = isAdmin ? await userRepo.getAll() : [];
    const totalUsers = isAdmin ? allUsers.length : 1;

    const pendingRequests = await requestRepo.getAll(
      isAdmin ? { status: 'PENDING' } : { userId: req.user.id, status: 'PENDING' }
    );
    const pendingRequestsUsdt = pendingRequests.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

    // Aggregate balances
    const totalUsdtBalance = wallets.reduce((acc, w) => acc + (Number(w.balanceUSDT) || 0), 0);
    const totalTrxBalance = wallets.reduce((acc, w) => acc + (Number(w.balanceTRX) || 0), 0);

    // Filter transactions by selected time range
    const rangedTxs = transactions.filter((tx) => {
      const t = new Date(tx.createdAt).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });

    let totalDepositsUsdt = 0;
    let totalWithdrawalsUsdt = 0;
    let incomingCount = 0;
    let outgoingCount = 0;
    let total24hVolumeUsdt = 0;
    let confirmedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;

    let availableUsdt = 0;
    let pendingUsdt = 0;

    const methodCounts = {
      'TronLink Web3': { count: 0, volume: 0 },
      'Hot Wallet': { count: 0, volume: 0 },
      'Testnet Simulator': { count: 0, volume: 0 },
      'Direct On-Chain': { count: 0, volume: 0 }
    };

    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const bucketCount = Math.min(14, Math.max(1, days));
    const daysMap = {};

    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(end.getTime() - i * 24 * 60 * 60 * 1000);
      const dayKey = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      daysMap[dayKey] = {
        day: dayKey,
        deposits: 0,
        withdrawals: 0,
        total: 0,
        registrations: 0,
        walletsCreated: 0
      };
    }

    // Count registrations & wallets per day for admin chart
    if (isAdmin) {
      allUsers.forEach((u) => {
        const k = new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (daysMap[k]) daysMap[k].registrations += 1;
      });
      wallets.forEach((w) => {
        const k = new Date(w.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (daysMap[k]) daysMap[k].walletsCreated += 1;
      });
    }

    rangedTxs.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const txTime = new Date(tx.createdAt).getTime();

      // Method classification
      const note = String(tx.meta?.note || '').toLowerCase();
      let methodKey = 'Direct On-Chain';
      if (tx.isSimulated) methodKey = 'Testnet Simulator';
      else if (note.includes('tronlink')) methodKey = 'TronLink Web3';
      else if (note.includes('custodial') || note.includes('hot wallet')) methodKey = 'Hot Wallet';

      methodCounts[methodKey].count += 1;
      methodCounts[methodKey].volume += amt;

      if (tx.status === 'CONFIRMED') {
        confirmedCount++;
        availableUsdt += amt;
        if (tx.type === 'DEPOSIT') {
          totalDepositsUsdt += amt;
          incomingCount++;
        } else if (tx.type === 'WITHDRAWAL' || tx.type === 'TRANSFER') {
          totalWithdrawalsUsdt += amt;
          outgoingCount++;
        }

        if (txTime >= oneDayAgo) {
          total24hVolumeUsdt += amt;
        }

        const txDayKey = new Date(tx.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (daysMap[txDayKey]) {
          if (tx.type === 'DEPOSIT') {
            daysMap[txDayKey].deposits += amt;
          } else {
            daysMap[txDayKey].withdrawals += amt;
          }
          daysMap[txDayKey].total += amt;
        }
      } else if (tx.status === 'PENDING') {
        pendingCount++;
        pendingUsdt += amt;
      } else if (tx.status === 'FAILED') {
        failedCount++;
      }
    });

    const totalTxsCount = rangedTxs.length;
    const confirmedRate = totalTxsCount > 0 ? parseFloat(((confirmedCount / totalTxsCount) * 100).toFixed(1)) : 100;
    const netFlowUsdt = parseFloat((totalDepositsUsdt - totalWithdrawalsUsdt).toFixed(2));

    const methodBreakdown = Object.entries(methodCounts)
      .map(([name, val]) => ({
        name,
        count: val.count,
        volume: parseFloat(val.volume.toFixed(2)),
        percent: totalTxsCount > 0 ? Math.round((val.count / totalTxsCount) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count);

    const topWallets = [...wallets]
      .sort((a, b) => (Number(b.balanceUSDT) || 0) - (Number(a.balanceUSDT) || 0))
      .slice(0, 5)
      .map((w) => ({
        address: w.address,
        label: w.label,
        type: w.type,
        balanceUSDT: Number(w.balanceUSDT) || 0,
        balanceTRX: Number(w.balanceTRX) || 0
      }));

    const net = getNetworkConfig();
    const dbStatus = getDBStatus();

    res.json({
      success: true,
      data: {
        range: rangeKey,
        metrics: {
          totalUsdtBalance: parseFloat(totalUsdtBalance.toFixed(2)),
          totalTrxBalance: parseFloat(totalTrxBalance.toFixed(2)),
          totalDepositsUsdt: parseFloat(totalDepositsUsdt.toFixed(2)),
          totalIncomingUsdt: parseFloat(totalDepositsUsdt.toFixed(2)),
          totalWithdrawalsUsdt: parseFloat(totalWithdrawalsUsdt.toFixed(2)),
          totalOutgoingUsdt: parseFloat(totalWithdrawalsUsdt.toFixed(2)),
          incomingCount,
          outgoingCount,
          netFlowUsdt,
          availableVolumeUsdt: parseFloat(availableUsdt.toFixed(2)),
          pendingVolumeUsdt: parseFloat((pendingUsdt + pendingRequestsUsdt).toFixed(2)),
          pendingRequestsCount: pendingRequests.length,
          total24hVolumeUsdt: parseFloat(total24hVolumeUsdt.toFixed(2)),
          totalWallets: wallets.length,
          connectedWallets: wallets.length,
          totalUsers,
          totalTransactions: totalTxsCount,
          confirmedTxs: confirmedCount,
          pendingTxs: pendingCount,
          failedTxs: failedCount,
          confirmedRate
        },
        chartData: Object.values(daysMap),
        methodBreakdown,
        topWallets,
        recentTransactions: rangedTxs.slice(0, 10),
        system: {
          network: currentNetworkKey,
          networkName: net.name,
          fullHost: net.fullHost,
          usdtContract: net.usdtContract,
          explorer: net.explorer,
          hasTronGridKey: Boolean(process.env.TRONGRID_API_KEY),
          updatedAt: new Date().toISOString(),
          database: {
            type: isMongoAvailable() ? 'MongoDB Atlas / Connected' : 'In-Memory Cache (MongoDB Offline)',
            connected: dbStatus.connected,
            host: dbStatus.host
          }
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/admin/audit-logs - Filterable admin audit trail
const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, category = 'ALL', search = '' } = req.query;
    const result = await auditRepo.getAll({
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 50,
      category,
      search
    });

    res.json({
      success: true,
      data: result.logs,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit) || 1
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/admin/monitor - Live API, Blockchain & Third-Party Service Health
const getSystemMonitor = async (req, res) => {
  try {
    const [chainHealth, dbStatus] = await Promise.all([
      getChainHealthSnapshot(),
      Promise.resolve(getDBStatus())
    ]);

    const services = [
      {
        name: 'TronGrid API',
        role: 'USDT balance, transaction history, blockchain data & broadcast',
        importance: 'Required',
        status: chainHealth.tronGridV1.online ? 'ONLINE' : 'DEGRADED',
        latencyMs: chainHealth.tronGridV1.latencyMs,
        configured: chainHealth.hasApiKey,
        endpoint: chainHealth.fullHost,
        note: chainHealth.hasApiKey
          ? 'TRON-PRO-API-KEY active (3M credits/day tier)'
          : 'Running without API key (100 credits/s public limit — add TRONGRID_API_KEY)'
      },
      {
        name: 'TronLink Wallet',
        role: 'Browser wallet connect (TIP-1102 eth_requestAccounts) & user tx approval',
        importance: 'Required',
        status: 'CLIENT_SDK_READY',
        latencyMs: null,
        configured: true,
        endpoint: 'https://www.tronlink.org/',
        note: 'Client-side window.tron / window.tronWeb provider integration active'
      },
      {
        name: 'TronWeb SDK',
        role: 'TRON blockchain smart contract & keypair integration (v6.0.0)',
        importance: 'Required',
        status: chainHealth.rpc.online ? 'ONLINE' : 'DEGRADED',
        latencyMs: chainHealth.rpc.latencyMs,
        configured: true,
        endpoint: chainHealth.fullHost,
        note: `Latest block #${chainHealth.rpc.latestBlock || 'N/A'}`
      },
      {
        name: 'TronScan Explorer API',
        role: 'Transaction verification & public explorer links',
        importance: 'Optional',
        status: 'ACTIVE',
        latencyMs: null,
        configured: true,
        endpoint: getNetworkConfig().explorer,
        note: 'Direct transaction & address explorer links enabled'
      },
      {
        name: 'WalletConnect / Adapter',
        role: 'Multi-wallet watch-only & external address linking',
        importance: 'Optional',
        status: 'AVAILABLE',
        latencyMs: null,
        configured: true,
        endpoint: 'Built-in Multi-Wallet Manager',
        note: 'Supports watch-only import & TronLink simultaneous linking'
      },
      {
        name: 'Email / Login Alerts',
        role: 'Login alerts, security audit notifications & OTP readiness',
        importance: 'Recommended',
        status: process.env.SMTP_HOST ? 'CONFIGURED' : 'IN_APP_AUDIT',
        latencyMs: null,
        configured: Boolean(process.env.SMTP_HOST),
        endpoint: 'In-App Security Audit + SMTP Hook',
        note: process.env.SMTP_HOST ? 'SMTP provider configured' : 'Logged to Audit Trail (add SMTP env vars for external email delivery)'
      },
      {
        name: 'Cloud Hosting & MongoDB',
        role: 'Vercel Serverless + MongoDB Atlas persistence',
        importance: 'Required',
        status: dbStatus.connected ? 'CONNECTED' : 'MEMORY_FALLBACK',
        latencyMs: null,
        configured: Boolean(process.env.MONGODB_URI),
        endpoint: dbStatus.host,
        note: dbStatus.connected
          ? `Connected to MongoDB (${dbStatus.name})`
          : 'Using in-memory cache fallback — configure MONGODB_URI for cloud persistence'
      }
    ];

    res.json({
      success: true,
      data: {
        checkedAt: new Date().toISOString(),
        chainHealth,
        database: dbStatus,
        services
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/admin/add-funds - Admin adds any custom amount of USDT/TRX to Admin Treasury or selected wallet
const addAdminFunds = async (req, res) => {
  try {
    const { walletAddress, amountUSDT, amountTRX = 0, note = '' } = req.body;
    const usdtToAdd = Number(amountUSDT);
    const trxToAdd = Number(amountTRX) || 0;

    if (!usdtToAdd || usdtToAdd <= 0) {
      return res.status(400).json({ success: false, message: 'Amount USDT must be greater than 0.' });
    }

    const net = getNetworkConfig();
    let targetWallet = null;

    if (walletAddress) {
      targetWallet = await walletRepo.findByAddress(walletAddress);
      if (!targetWallet) {
        return res.status(404).json({ success: false, message: 'Selected wallet not found.' });
      }
    } else {
      // Find existing Admin Treasury / Hot Wallet or auto-create one
      const allWallets = await walletRepo.getAll();
      targetWallet =
        allWallets.find((w) => w.type === 'TREASURY' || w.type === 'HOT_WALLET') ||
        allWallets.find((w) => String(w.ownerId) === String(req.user.id));

      if (!targetWallet) {
        const generated = await generateTronWallet();
        targetWallet = await walletRepo.create({
          address: generated.address,
          hexAddress: generated.hexAddress,
          privateKey: generated.privateKey,
          label: 'Admin Treasury Wallet',
          type: 'TREASURY',
          balanceUSDT: 0,
          balanceTRX: 0,
          network: net.name,
          notes: 'Auto-created Admin Treasury for user payouts',
          ownerId: req.user.id,
          ownerEmail: req.user.email
        });
      }
    }

    const newUsdt = parseFloat(((Number(targetWallet.balanceUSDT) || 0) + usdtToAdd).toFixed(6));
    const newTrx = parseFloat(((Number(targetWallet.balanceTRX) || 0) + trxToAdd).toFixed(6));

    const updatedWallet = await walletRepo.updateBalance(targetWallet.address, {
      balanceUSDT: newUsdt,
      balanceTRX: newTrx
    });

    const chars = '0123456789abcdef';
    let txHash = '';
    for (let i = 0; i < 64; i++) txHash += chars.charAt(Math.floor(Math.random() * chars.length));

    await transactionRepo.create({
      txHash,
      fromAddress: 'ADMIN_TREASURY_TOPUP',
      toAddress: targetWallet.address,
      amount: usdtToAdd,
      token: 'USDT-TRC20',
      type: 'DEPOSIT',
      status: 'CONFIRMED',
      feeTRX: 0,
      network: `${net.name} (Admin Top-Up)`,
      isSimulated: true,
      explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: note || `Admin added +${usdtToAdd} USDT to ${targetWallet.label}` }
    });

    await auditRepo.create({
      action: 'ADMIN_FUNDS_ADDED',
      category: 'ADMIN',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: targetWallet.address,
      status: 'SUCCESS',
      details: `Added +${usdtToAdd} USDT${trxToAdd > 0 ? ` and +${trxToAdd} TRX` : ''} to ${targetWallet.label}`
    });

    res.status(201).json({
      success: true,
      message: `Added ${usdtToAdd} USDT to ${targetWallet.label}! New balance: $${newUsdt} USDT.`,
      data: {
        wallet: updatedWallet || { ...targetWallet, balanceUSDT: newUsdt, balanceTRX: newTrx },
        txHash
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getAuditLogs,
  getSystemMonitor,
  addAdminFunds
};
