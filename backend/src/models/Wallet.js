const mongoose = require('mongoose');

const WalletSchema = new mongoose.Schema(
  {
    address: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    hexAddress: {
      type: String,
      trim: true
    },
    privateKey: {
      type: String,
      select: false // Protected by default
    },
    label: {
      type: String,
      default: 'TRC20 Deposit Wallet'
    },
    type: {
      type: String,
      enum: ['HOT_WALLET', 'DEPOSIT', 'USER_MANAGED', 'TREASURY'],
      default: 'DEPOSIT'
    },
    balanceUSDT: {
      type: Number,
      default: 0
    },
    balanceTRX: {
      type: Number,
      default: 0
    },
    lastSyncedAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    },
    network: {
      type: String,
      default: 'nile'
    },
    notes: {
      type: String,
      default: ''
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

module.exports = mongoose.model('Wallet', WalletSchema);
