const { transactionRepo } = require('../utils/dataStore');
const { getTransactionDetails } = require('../utils/tronWebHelper');

// GET /api/transactions - Filterable, searchable transaction history
const getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 50, type, status, search } = req.query;
    const result = await transactionRepo.getAll({
      page: parseInt(page),
      limit: parseInt(limit),
      type,
      status,
      search
    });

    res.json({
      success: true,
      data: result.transactions,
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

// GET /api/transactions/:txHash - Get detailed transaction
const getTransactionByHash = async (req, res) => {
  try {
    const { txHash } = req.params;
    let tx = await transactionRepo.findByHash(txHash);

    // If not simulated, attempt to query live status from TRON network
    if (tx && !tx.isSimulated) {
      try {
        const liveInfo = await getTransactionDetails(txHash);
        if (liveInfo && liveInfo.confirmed && tx.status !== 'CONFIRMED') {
          tx = await transactionRepo.updateStatus(txHash, 'CONFIRMED', liveInfo.blockNumber, liveInfo.fee);
        }
      } catch (e) {
        // Continue with recorded state
      }
    }

    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction record not found' });
    }

    res.json({ success: true, data: tx });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getTransactions,
  getTransactionByHash
};
