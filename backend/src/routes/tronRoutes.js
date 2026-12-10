const express = require('express');
const router = express.Router();
const {
  transferUsdt,
  recordExternalTx,
  checkAddress,
  getTxInfo,
  getNetworkInfo,
  switchNetwork
} = require('../controllers/tronController');

router.post('/transfer', transferUsdt);
router.post('/record-external-tx', recordExternalTx);
router.get('/check-address/:address', checkAddress);
router.get('/tx/:txId', getTxInfo);
router.get('/network', getNetworkInfo);
router.post('/network', switchNetwork);

module.exports = router;
