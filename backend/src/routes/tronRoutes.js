const express = require('express');
const router = express.Router();
const {
  transferUsdt,
  recordExternalTx,
  checkAddress,
  getTxInfo,
  getNetworkInfo,
  switchNetwork,
  getTrxPrice
} = require('../controllers/tronController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.post('/transfer', requireAuth, transferUsdt);
router.post('/record-external-tx', requireAuth, recordExternalTx);
router.get('/check-address/:address', checkAddress);
router.get('/tx/:txId', getTxInfo);
router.get('/network', getNetworkInfo);
router.get('/price', getTrxPrice);
router.post('/network', requireAuth, requireAdmin, switchNetwork);

module.exports = router;
