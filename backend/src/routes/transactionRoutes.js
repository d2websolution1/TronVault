const express = require('express');
const router = express.Router();
const {
  getTransactions,
  getTransactionByHash
} = require('../controllers/transactionController');
const { requireAuth } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', getTransactions);
router.get('/:txHash', getTransactionByHash);

module.exports = router;
