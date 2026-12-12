const express = require('express');
const router = express.Router();
const {
  getAllWallets,
  generateNewWallet,
  importWallet,
  syncWalletBalance,
  syncAllWallets,
  syncWalletTransactions,
  deleteWallet
} = require('../controllers/walletController');
const { requireAuth } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', getAllWallets);
router.post('/generate', generateNewWallet);
router.post('/import', importWallet);
router.post('/sync-all', syncAllWallets);
router.post('/:address/sync', syncWalletBalance);
router.post('/:address/sync-transactions', syncWalletTransactions);
router.delete('/:address', deleteWallet);

module.exports = router;
