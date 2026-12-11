const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema(
  {
    txHash: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    fromAddress: {
      type: String,
      required: true,
      trim: true
    },
    toAddress: {
      type: String,
      required: true,
      trim: true
    },
    amount: {
      type: Number,
      required: true
    },
    token: {
      type: String,
      default: 'USDT-TRC20'
    },
    type: {
      type: String,
      enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'SIMULATION'],
      default: 'TRANSFER'
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'PENDING', 'FAILED'],
      default: 'PENDING'
    },
    blockNumber: {
      type: Number,
      default: null
    },
    feeTRX: {
      type: Number,
      default: 0
    },
    network: {
      type: String,
      default: 'nile'
    },
    isSimulated: {
      type: Boolean,
      default: false
    },
    explorerUrl: {
      type: String,
      default: ''
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    ownerId: {
      type: String,
      default: null,
      index: true
    },
    ownerEmail: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', TransactionSchema);
