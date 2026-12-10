const express = require('express');
const router = express.Router();
const {
  simulateDeposit,
  simulateWithdrawal,
  simulateFaucet,
  simulateBatchTransactions
} = require('../controllers/simulatorController');

router.post('/deposit', simulateDeposit);
router.post('/withdrawal', simulateWithdrawal);
router.post('/faucet', simulateFaucet);
router.post('/batch', simulateBatchTransactions);

module.exports = router;
