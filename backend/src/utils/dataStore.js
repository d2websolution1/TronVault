const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

// In-memory store fallback
const memoryWallets = new Map();
const memoryTransactions = new Map();

// Seed initial default hot wallet and demo wallets if empty
const initDefaultData = () => {
  if (memoryWallets.size === 0) {
    const defaultHot = {
      _id: 'w_hot_1',
      address: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
      hexAddress: '41f4d924197e4128f742f1f5062a42b10a26d7c711',
      label: 'Main Operational Hot Wallet',
      type: 'HOT_WALLET',
      balanceUSDT: 50000.00,
      balanceTRX: 1250.50,
      lastSyncedAt: new Date(),
      isActive: true,
      network: 'nile',
      notes: 'Default hot wallet for automated withdrawals and liquidity',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const defaultDeposit1 = {
      _id: 'w_dep_1',
      address: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
      hexAddress: '4143a5796dfb2e2d9620b78d3876e5d808f3284a12',
      label: 'User Deposit Gateway #1',
      type: 'DEPOSIT',
      balanceUSDT: 12450.00,
      balanceTRX: 84.20,
      lastSyncedAt: new Date(),
      isActive: true,
      network: 'nile',
      notes: 'Customer deposit pool address',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    const defaultDeposit2 = {
      _id: 'w_dep_2',
      address: 'TL9bN45M8vC2xP1qZ7eW6rT8yU3iO0pAsD',
      hexAddress: '4172b84920c75691e8473bb61358319f3d61129b14',
      label: 'VIP Custody Vault',
      type: 'TREASURY',
      balanceUSDT: 185000.00,
      balanceTRX: 4500.00,
      lastSyncedAt: new Date(),
      isActive: true,
      network: 'nile',
      notes: 'Cold storage reserve',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    memoryWallets.set(defaultHot.address, defaultHot);
    memoryWallets.set(defaultDeposit1.address, defaultDeposit1);
    memoryWallets.set(defaultDeposit2.address, defaultDeposit2);
  }

  if (memoryTransactions.size === 0) {
    const demoTxs = [
      {
        _id: 'tx_1',
        txHash: '98d3480838dbd2c0b315ca9418640fae41846b4e4776110f06fce961d6f51cb7',
        fromAddress: 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj',
        toAddress: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
        amount: 2500.00,
        token: 'USDT-TRC20',
        type: 'DEPOSIT',
        status: 'CONFIRMED',
        blockNumber: 49821430,
        feeTRX: 13.82,
        network: 'nile',
        isSimulated: false,
        explorerUrl: 'https://nile.tronscan.org/#/transaction/98d3480838dbd2c0b315ca9418640fae41846b4e4776110f06fce961d6f51cb7',
        createdAt: new Date(Date.now() - 1000 * 60 * 25),
        updatedAt: new Date(Date.now() - 1000 * 60 * 25)
      },
      {
        _id: 'tx_2',
        txHash: 'e4a29cf05d6cb251c6e18f2d6582a89c933dae5d89f13d808c1d354b38bf2ca1',
        fromAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
        toAddress: 'TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6',
        amount: 1200.00,
        token: 'USDT-TRC20',
        type: 'WITHDRAWAL',
        status: 'CONFIRMED',
        blockNumber: 49821210,
        feeTRX: 27.50,
        network: 'nile',
        isSimulated: false,
        explorerUrl: 'https://nile.tronscan.org/#/transaction/e4a29cf05d6cb251c6e18f2d6582a89c933dae5d89f13d808c1d354b38bf2ca1',
        createdAt: new Date(Date.now() - 1000 * 60 * 90),
        updatedAt: new Date(Date.now() - 1000 * 60 * 90)
      },
      {
        _id: 'tx_3',
        txHash: '73b841a0e9fcb11a9e88e1a5f643e2189d287bb16da32454a819b5c21ef9a2c3',
        fromAddress: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
        toAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
        amount: 850.00,
        token: 'USDT-TRC20',
        type: 'TRANSFER',
        status: 'CONFIRMED',
        blockNumber: 49820980,
        feeTRX: 14.10,
        network: 'nile',
        isSimulated: true,
        explorerUrl: 'https://nile.tronscan.org/#/transaction/73b841a0e9fcb11a9e88e1a5f643e2189d287bb16da32454a819b5c21ef9a2c3',
        createdAt: new Date(Date.now() - 1000 * 60 * 180),
        updatedAt: new Date(Date.now() - 1000 * 60 * 180)
      }
    ];

    demoTxs.forEach((t) => memoryTransactions.set(t.txHash, t));
  }
};

initDefaultData();

const isMongoAvailable = () => mongoose.connection.readyState === 1;

// Wallet Repository
const walletRepo = {
  async getAll() {
    if (isMongoAvailable()) {
      try {
        const wallets = await Wallet.find().sort({ createdAt: -1 });
        if (wallets.length > 0) return wallets;
      } catch (err) {
        console.warn('MongoDB query failed, falling back to memory store:', err.message);
      }
    }
    return Array.from(memoryWallets.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findByAddress(address) {
    if (isMongoAvailable()) {
      try {
        const w = await Wallet.findOne({ address });
        if (w) return w;
      } catch (err) {}
    }
    return memoryWallets.get(address) || null;
  },

  async create(walletData) {
    let saved;
    if (isMongoAvailable()) {
      try {
        saved = await Wallet.create(walletData);
      } catch (err) {
        console.warn('MongoDB create failed:', err.message);
      }
    }
    const memData = {
      _id: saved?._id || `w_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...walletData
    };
    memoryWallets.set(walletData.address, memData);
    return saved || memData;
  },

  async updateBalance(address, { balanceUSDT, balanceTRX }) {
    if (isMongoAvailable()) {
      try {
        await Wallet.updateOne(
          { address },
          { $set: { balanceUSDT, balanceTRX, lastSyncedAt: new Date() } }
        );
      } catch (err) {}
    }
    const mem = memoryWallets.get(address);
    if (mem) {
      if (balanceUSDT !== undefined) mem.balanceUSDT = balanceUSDT;
      if (balanceTRX !== undefined) mem.balanceTRX = balanceTRX;
      mem.lastSyncedAt = new Date();
      mem.updatedAt = new Date();
    }
    return mem;
  },

  async delete(address) {
    if (isMongoAvailable()) {
      try {
        await Wallet.deleteOne({ address });
      } catch (err) {}
    }
    return memoryWallets.delete(address);
  }
};

// Transaction Repository
const transactionRepo = {
  async getAll({ page = 1, limit = 50, type, status, search } = {}) {
    if (isMongoAvailable()) {
      try {
        const query = {};
        if (type) query.type = type;
        if (status) query.status = status;
        if (search) {
          query.$or = [
            { txHash: { $regex: search, $options: 'i' } },
            { fromAddress: { $regex: search, $options: 'i' } },
            { toAddress: { $regex: search, $options: 'i' } }
          ];
        }
        const total = await Transaction.countDocuments(query);
        const transactions = await Transaction.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit);

        if (total > 0) {
          return { transactions, total, page: Number(page), limit: Number(limit) };
        }
      } catch (err) {
        console.warn('MongoDB query failed for transactions:', err.message);
      }
    }

    let items = Array.from(memoryTransactions.values());
    if (type) items = items.filter((t) => t.type === type);
    if (status) items = items.filter((t) => t.status === status);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (t) =>
          t.txHash.toLowerCase().includes(q) ||
          t.fromAddress.toLowerCase().includes(q) ||
          t.toAddress.toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = items.length;
    const startIndex = (page - 1) * limit;
    const transactions = items.slice(startIndex, startIndex + limit);

    return { transactions, total, page: Number(page), limit: Number(limit) };
  },

  async findByHash(txHash) {
    if (isMongoAvailable()) {
      try {
        const tx = await Transaction.findOne({ txHash });
        if (tx) return tx;
      } catch (err) {}
    }
    return memoryTransactions.get(txHash) || null;
  },

  async create(txData) {
    let saved;
    if (isMongoAvailable()) {
      try {
        saved = await Transaction.create(txData);
      } catch (err) {
        console.warn('MongoDB transaction create failed:', err.message);
      }
    }
    const memTx = {
      _id: saved?._id || `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...txData
    };
    memoryTransactions.set(txData.txHash, memTx);
    return saved || memTx;
  },

  async updateStatus(txHash, status, blockNumber = null, feeTRX = 0) {
    if (isMongoAvailable()) {
      try {
        await Transaction.updateOne(
          { txHash },
          { $set: { status, blockNumber, feeTRX, updatedAt: new Date() } }
        );
      } catch (err) {}
    }
    const mem = memoryTransactions.get(txHash);
    if (mem) {
      mem.status = status;
      if (blockNumber) mem.blockNumber = blockNumber;
      if (feeTRX) mem.feeTRX = feeTRX;
      mem.updatedAt = new Date();
    }
    return mem;
  }
};

module.exports = {
  walletRepo,
  transactionRepo,
  isMongoAvailable
};
