const express = require('express');
const router = express.Router();
const {
  simulateDeposit,
  simulateWithdrawal,
  simulateFaucet,
  simulateBatchTransactions
} = require('../controllers/simulatorController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.post('/deposit', requireAdmin, simulateDeposit);
router.post('/withdrawal', simulateWithdrawal);
router.post('/faucet', requireAdmin, simulateFaucet);
router.post('/batch', requireAdmin, simulateBatchTransactions);

module.exports = router;
