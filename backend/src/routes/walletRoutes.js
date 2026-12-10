const express = require('express');
const router = express.Router();
const {
  getAllWallets,
  generateNewWallet,
  importWallet,
  syncWalletBalance,
  syncAllWallets,
  deleteWallet
} = require('../controllers/walletController');

router.get('/', getAllWallets);
router.post('/generate', generateNewWallet);
router.post('/import', importWallet);
router.post('/sync-all', syncAllWallets);
router.post('/:address/sync', syncWalletBalance);
router.delete('/:address', deleteWallet);

module.exports = router;
