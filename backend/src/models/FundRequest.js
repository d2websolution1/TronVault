const mongoose = require('mongoose');

const FundRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    userName: {
      type: String,
      required: true,
      trim: true
    },
    userEmail: {
      type: String,
      required: true,
      trim: true
    },
    requestType: {
      type: String,
      enum: ['TOPUP_REQUEST', 'WITHDRAWAL_REQUEST'],
      default: 'TOPUP_REQUEST'
    },
    sourceAddress: {
      type: String,
      default: '',
      trim: true
    },
    targetAddress: {
      type: String,
      required: true,
      trim: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0.000001
    },
    note: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true
    },
    txHash: {
      type: String,
      default: ''
    },
    explorerUrl: {
      type: String,
      default: ''
    },
    transferMode: {
      type: String,
      default: ''
    },
    reviewedBy: {
      type: String,
      default: ''
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('FundRequest', FundRequestSchema);
