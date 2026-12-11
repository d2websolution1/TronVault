const { userRepo, walletRepo, transactionRepo, isMongoAvailable } = require('../utils/dataStore');
const { getNetworkConfig, currentNetworkKey } = require('../config/tron');
const { getDBStatus } = require('../config/db');

// GET /api/admin/dashboard - Aggregated metrics and analytics (role-scoped)
const getDashboardStats = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const wallets = await walletRepo.getAll(isAdmin ? {} : { ownerId: req.user.id });
    const walletAddresses = wallets.map((w) => w.address);

    const { transactions } = await transactionRepo.getAll(
      isAdmin
        ? { limit: 1000 }
        : { limit: 1000, ownerId: req.user.id, walletAddresses }
    );
    const totalUsers = isAdmin ? await userRepo.count() : 1;

    // Aggregate balances
    const totalUsdtBalance = wallets.reduce((acc, w) => acc + (Number(w.balanceUSDT) || 0), 0);
    const totalTrxBalance = wallets.reduce((acc, w) => acc + (Number(w.balanceTRX) || 0), 0);

    // Aggregate transaction volume & status
    let totalDepositsUsdt = 0;
    let totalWithdrawalsUsdt = 0;
    let total24hVolumeUsdt = 0;
    let confirmedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;

    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

    // 7-day volume chart buckets
    const daysMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dayKey = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      daysMap[dayKey] = { day: dayKey, deposits: 0, withdrawals: 0, total: 0 };
    }

    transactions.forEach((tx) => {
      const amt = Number(tx.amount) || 0;
      const txTime = new Date(tx.createdAt).getTime();

      if (tx.status === 'CONFIRMED') {
        confirmedCount++;
        if (tx.type === 'DEPOSIT') {
          totalDepositsUsdt += amt;
        } else if (tx.type === 'WITHDRAWAL') {
          totalWithdrawalsUsdt += amt;
        }

        if (txTime >= oneDayAgo) {
          total24hVolumeUsdt += amt;
        }

        // Fill chart day bucket if within 7 days
        const txDayKey = new Date(tx.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (daysMap[txDayKey]) {
          if (tx.type === 'DEPOSIT') {
            daysMap[txDayKey].deposits += amt;
          } else if (tx.type === 'WITHDRAWAL') {
            daysMap[txDayKey].withdrawals += amt;
          }
          daysMap[txDayKey].total += amt;
        }
      } else if (tx.status === 'PENDING') {
        pendingCount++;
      } else if (tx.status === 'FAILED') {
        failedCount++;
      }
    });

    const net = getNetworkConfig();
    const dbStatus = getDBStatus();

    res.json({
      success: true,
      data: {
        metrics: {
          totalUsdtBalance: parseFloat(totalUsdtBalance.toFixed(2)),
          totalTrxBalance: parseFloat(totalTrxBalance.toFixed(2)),
          totalDepositsUsdt: parseFloat(totalDepositsUsdt.toFixed(2)),
          totalWithdrawalsUsdt: parseFloat(totalWithdrawalsUsdt.toFixed(2)),
          total24hVolumeUsdt: parseFloat(total24hVolumeUsdt.toFixed(2)),
          totalWallets: wallets.length,
          totalUsers,
          totalTransactions: transactions.length,
          confirmedTxs: confirmedCount,
          pendingTxs: pendingCount,
          failedTxs: failedCount
        },
        chartData: Object.values(daysMap),
        recentTransactions: transactions.slice(0, 8),
        system: {
          network: currentNetworkKey,
          networkName: net.name,
          fullHost: net.fullHost,
          usdtContract: net.usdtContract,
          explorer: net.explorer,
          database: {
            type: isMongoAvailable() ? 'MongoDB Atlas / Connected' : 'In-Memory Cache (MongoDB Connecting)',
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

module.exports = {
  getDashboardStats
};
