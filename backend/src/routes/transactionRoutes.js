const express = require('express');
const router = express.Router();
const {
  getTransactions,
  getTransactionByHash
} = require('../controllers/transactionController');

router.get('/', getTransactions);
router.get('/:txHash', getTransactionByHash);

module.exports = router;
