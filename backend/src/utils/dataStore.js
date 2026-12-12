const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');
const { hashPassword } = require('./auth');

// In-memory store fallback (used when MongoDB is offline / not configured)
const memoryUsers = new Map(); // keyed by lowercase email
const memoryWallets = new Map(); // keyed by address
const memoryTransactions = new Map(); // keyed by txHash
const memoryAuditLogs = []; // newest first

let mongoSeeded = false;

const sanitizeUser = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.passwordHash;
  return obj;
};

const getDefaultWalletsData = () => [
  {
    _id: 'w_hot_1',
    address: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
    hexAddress: '41f4d924197e4128f742f1f5062a42b10a26d7c711',
    label: 'Main Operational Hot Wallet',
    type: 'HOT_WALLET',
    balanceUSDT: 50000.0,
    balanceTRX: 1250.5,
    lastSyncedAt: new Date(),
    isActive: true,
    network: 'nile',
    notes: 'Default hot wallet for automated withdrawals and liquidity',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'w_dep_1',
    address: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
    hexAddress: '4143a5796dfb2e2d9620b78d3876e5d808f3284a12',
    label: 'User Deposit Gateway #1',
    type: 'DEPOSIT',
    balanceUSDT: 12450.0,
    balanceTRX: 84.2,
    lastSyncedAt: new Date(),
    isActive: true,
    network: 'nile',
    notes: 'Customer deposit pool address',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'w_dep_2',
    address: 'TL9bN45M8vC2xP1qZ7eW6rT8yU3iO0pAsD',
    hexAddress: '4172b84920c75691e8473bb61358319f3d61129b14',
    label: 'VIP Custody Vault',
    type: 'TREASURY',
    balanceUSDT: 185000.0,
    balanceTRX: 4500.0,
    lastSyncedAt: new Date(),
    isActive: true,
    network: 'nile',
    notes: 'Cold storage reserve',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const getDefaultTransactionsData = () => [
  {
    _id: 'tx_1',
    txHash: '98d3480838dbd2c0b315ca9418640fae41846b4e4776110f06fce961d6f51cb7',
    fromAddress: 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj',
    toAddress: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
    amount: 2500.0,
    token: 'USDT-TRC20',
    type: 'DEPOSIT',
    status: 'CONFIRMED',
    blockNumber: 49821430,
    feeTRX: 13.82,
    network: 'nile',
    isSimulated: false,
    explorerUrl: 'https://nile.tronscan.org/#/transaction/98d3480838dbd2c0b315ca9418640fae41846b4e4776110f06fce961d6f51cb7',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(Date.now() - 1000 * 60 * 25),
    updatedAt: new Date(Date.now() - 1000 * 60 * 25)
  },
  {
    _id: 'tx_2',
    txHash: 'e4a29cf05d6cb251c6e18f2d6582a89c933dae5d89f13d808c1d354b38bf2ca1',
    fromAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
    toAddress: 'TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6',
    amount: 1200.0,
    token: 'USDT-TRC20',
    type: 'WITHDRAWAL',
    status: 'CONFIRMED',
    blockNumber: 49821210,
    feeTRX: 27.5,
    network: 'nile',
    isSimulated: false,
    explorerUrl: 'https://nile.tronscan.org/#/transaction/e4a29cf05d6cb251c6e18f2d6582a89c933dae5d89f13d808c1d354b38bf2ca1',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(Date.now() - 1000 * 60 * 90),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90)
  },
  {
    _id: 'tx_3',
    txHash: '73b841a0e9fcb11a9e88e1a5f643e2189d287bb16da32454a819b5c21ef9a2c3',
    fromAddress: 'TGJ52j5t2wJvW12P98bT3Q7fJk2eN8sQpL',
    toAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
    amount: 850.0,
    token: 'USDT-TRC20',
    type: 'TRANSFER',
    status: 'CONFIRMED',
    blockNumber: 49820980,
    feeTRX: 14.1,
    network: 'nile',
    isSimulated: true,
    explorerUrl: 'https://nile.tronscan.org/#/transaction/73b841a0e9fcb11a9e88e1a5f643e2189d287bb16da32454a819b5c21ef9a2c3',
    ownerId: null,
    ownerEmail: 'admin@tronvault.io',
    createdAt: new Date(Date.now() - 1000 * 60 * 180),
    updatedAt: new Date(Date.now() - 1000 * 60 * 180)
  }
];

const initDefaultData = () => {
  if (memoryUsers.size === 0) {
    const adminPassword = process.env.ADMIN_DEMO_PASSWORD || 'Admin@123';
    const defaultAdmin = {
      _id: 'usr_admin_1',
      name: 'Platform Admin',
      username: 'admin',
      email: 'admin@tronvault.io',
      passwordHash: hashPassword(adminPassword),
      role: 'admin',
      walletAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    memoryUsers.set(defaultAdmin.email, defaultAdmin);
  }

  if (memoryWallets.size === 0) {
    getDefaultWalletsData().forEach((w) => memoryWallets.set(w.address, w));
  }

  if (memoryTransactions.size === 0) {
    getDefaultTransactionsData().forEach((t) => memoryTransactions.set(t.txHash, t));
  }
};

initDefaultData();

const isMongoAvailable = () => mongoose.connection.readyState === 1;

/**
 * Seed initial admin & platform demo wallets into an empty MongoDB database once.
 */
const ensureMongoSeeded = async () => {
  if (mongoSeeded || !isMongoAvailable()) return;
  mongoSeeded = true;
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount === 0) {
      const adminPassword = process.env.ADMIN_DEMO_PASSWORD || 'Admin@123';
      await User.create({
        name: 'Platform Admin',
        username: 'admin',
        email: 'admin@tronvault.io',
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
        walletAddress: 'TY5aCq9H2b47Nq34T1rUeK2G8Y6vN9PmQs',
        isActive: true
      });
    }

    const walletCount = await Wallet.countDocuments();
    if (walletCount === 0) {
      const seedWallets = getDefaultWalletsData().map(({ _id, ...rest }) => rest);
      await Wallet.insertMany(seedWallets, { ordered: false }).catch(() => {});
    }

    const txCount = await Transaction.countDocuments();
    if (txCount === 0) {
      const seedTxs = getDefaultTransactionsData().map(({ _id, ...rest }) => rest);
      await Transaction.insertMany(seedTxs, { ordered: false }).catch(() => {});
    }
  } catch (err) {
    console.warn('MongoDB initial seed check skipped:', err.message);
  }
};

// User Repository
const userRepo = {
  async findByEmail(email, includePassword = false) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return null;

    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        const query = User.findOne({ email: normalized });
        if (includePassword) query.select('+passwordHash');
        const user = await query;
        return includePassword ? user : sanitizeUser(user);
      } catch (err) {
        console.warn('MongoDB findByEmail failed:', err.message);
      }
    }

    const memUser = memoryUsers.get(normalized) || null;
    if (!memUser) return null;
    return includePassword ? { ...memUser } : sanitizeUser(memUser);
  },

  async findByIdentifier(identifier, includePassword = false) {
    const raw = String(identifier || '').trim().toLowerCase();
    if (!raw) return null;
    const normalized = raw === 'admin' ? 'admin@tronvault.io' : raw;

    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        const query = User.findOne({
          $or: [{ email: normalized }, { email: raw }, { username: raw }]
        });
        if (includePassword) query.select('+passwordHash');
        const user = await query;
        return includePassword ? user : sanitizeUser(user);
      } catch (err) {
        console.warn('MongoDB findByIdentifier failed:', err.message);
      }
    }

    let memUser = memoryUsers.get(normalized) || memoryUsers.get(raw) || null;
    if (!memUser) {
      for (const u of memoryUsers.values()) {
        if (u.username && u.username.toLowerCase() === raw) {
          memUser = u;
          break;
        }
      }
    }
    if (!memUser) return null;
    return includePassword ? { ...memUser } : sanitizeUser(memUser);
  },

  async findById(id, includePassword = false) {
    if (!id) return null;
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const query = User.findById(id);
          if (includePassword) query.select('+passwordHash');
          const user = await query;
          if (user) return includePassword ? user : sanitizeUser(user);
        }
      } catch (err) {
        console.warn('MongoDB findById failed:', err.message);
      }
    }

    for (const u of memoryUsers.values()) {
      if (String(u._id) === String(id)) {
        return includePassword ? { ...u } : sanitizeUser(u);
      }
    }
    return null;
  },

  async create(userData) {
    const normalizedEmail = String(userData.email || '').trim().toLowerCase();
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      const created = await User.create({
        ...userData,
        email: normalizedEmail
      });
      return sanitizeUser(created);
    }

    const memUser = {
      _id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...userData,
      email: normalizedEmail
    };
    memoryUsers.set(normalizedEmail, memUser);
    return sanitizeUser(memUser);
  },

  async updateLastLogin(id) {
    const now = new Date();
    if (isMongoAvailable()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          await User.updateOne({ _id: id }, { $set: { lastLoginAt: now } });
          return;
        }
      } catch (err) {}
    }

    for (const u of memoryUsers.values()) {
      if (String(u._id) === String(id)) {
        u.lastLoginAt = now;
        u.updatedAt = now;
      }
    }
  },

  async updateWalletAddress(id, walletAddress) {
    if (isMongoAvailable()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          await User.updateOne({ _id: id }, { $set: { walletAddress } });
          return;
        }
      } catch (err) {}
    }

    for (const u of memoryUsers.values()) {
      if (String(u._id) === String(id)) {
        u.walletAddress = walletAddress;
        u.updatedAt = new Date();
      }
    }
  },

  async updateUser(id, updates) {
    const allowed = {};
    if (updates.name !== undefined) allowed.name = String(updates.name).trim();
    if (updates.phone !== undefined) allowed.phone = String(updates.phone).trim();
    if (updates.walletAddress !== undefined) allowed.walletAddress = String(updates.walletAddress).trim();
    if (updates.loginAlertsEnabled !== undefined) allowed.loginAlertsEnabled = Boolean(updates.loginAlertsEnabled);
    if (updates.twoFactorEnabled !== undefined) allowed.twoFactorEnabled = Boolean(updates.twoFactorEnabled);
    if (updates.isActive !== undefined) allowed.isActive = Boolean(updates.isActive);
    if (updates.role !== undefined && ['user', 'admin'].includes(updates.role)) allowed.role = updates.role;

    if (isMongoAvailable()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          const updated = await User.findByIdAndUpdate(id, { $set: allowed }, { new: true });
          return sanitizeUser(updated);
        }
      } catch (err) {
        console.warn('MongoDB updateUser failed:', err.message);
      }
    }

    for (const u of memoryUsers.values()) {
      if (String(u._id) === String(id)) {
        Object.assign(u, allowed, { updatedAt: new Date() });
        return sanitizeUser(u);
      }
    }
    return null;
  },

  async updatePassword(id, passwordHash) {
    if (isMongoAvailable()) {
      try {
        if (mongoose.Types.ObjectId.isValid(id)) {
          await User.updateOne({ _id: id }, { $set: { passwordHash } });
          return true;
        }
      } catch (err) {}
    }

    for (const u of memoryUsers.values()) {
      if (String(u._id) === String(id)) {
        u.passwordHash = passwordHash;
        u.updatedAt = new Date();
        return true;
      }
    }
    return false;
  },

  async getAll() {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        const users = await User.find().sort({ createdAt: -1 });
        return users.map(sanitizeUser);
      } catch (err) {
        console.warn('MongoDB userRepo.getAll failed:', err.message);
      }
    }
    return Array.from(memoryUsers.values())
      .map(sanitizeUser)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async count() {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        return await User.countDocuments();
      } catch (err) {}
    }
    return memoryUsers.size;
  }
};

// Wallet Repository
const walletRepo = {
  async getAll({ ownerId } = {}) {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        const query = ownerId ? { ownerId: String(ownerId) } : {};
        return await Wallet.find(query).sort({ createdAt: -1 });
      } catch (err) {
        console.warn('MongoDB walletRepo.getAll failed, falling back to memory store:', err.message);
      }
    }

    let items = Array.from(memoryWallets.values());
    if (ownerId) {
      items = items.filter((w) => String(w.ownerId) === String(ownerId));
    }
    return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async findByAddress(address) {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        return await Wallet.findOne({ address });
      } catch (err) {}
    }
    return memoryWallets.get(address) || null;
  },

  async create(walletData) {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      const saved = await Wallet.create(walletData);
      return saved;
    }

    const memData = {
      _id: `w_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ownerId: null,
      ownerEmail: null,
      ...walletData
    };
    memoryWallets.set(walletData.address, memData);
    return memData;
  },

  async updateBalance(address, { balanceUSDT, balanceTRX }) {
    if (isMongoAvailable()) {
      try {
        const updateFields = { lastSyncedAt: new Date() };
        if (balanceUSDT !== undefined) updateFields.balanceUSDT = balanceUSDT;
        if (balanceTRX !== undefined) updateFields.balanceTRX = balanceTRX;
        await Wallet.updateOne({ address }, { $set: updateFields });
        return await Wallet.findOne({ address });
      } catch (err) {}
    }

    const mem = memoryWallets.get(address);
    if (mem) {
      if (balanceUSDT !== undefined) mem.balanceUSDT = balanceUSDT;
      if (balanceTRX !== undefined) mem.balanceTRX = balanceTRX;
      mem.lastSyncedAt = new Date();
      mem.updatedAt = new Date();
    }
    return mem || null;
  },

  async delete(address) {
    if (isMongoAvailable()) {
      try {
        const res = await Wallet.deleteOne({ address });
        return res.deletedCount > 0;
      } catch (err) {}
    }
    return memoryWallets.delete(address);
  }
};

// Transaction Repository
const transactionRepo = {
  async getAll({ page = 1, limit = 50, type, status, search, ownerId, walletAddresses = [] } = {}) {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      try {
        const andConditions = [];

        if (ownerId) {
          const ownerOr = [{ ownerId: String(ownerId) }];
          if (walletAddresses.length > 0) {
            ownerOr.push({ fromAddress: { $in: walletAddresses } });
            ownerOr.push({ toAddress: { $in: walletAddresses } });
          }
          andConditions.push({ $or: ownerOr });
        }

        if (type) andConditions.push({ type });
        if (status) andConditions.push({ status });
        if (search) {
          andConditions.push({
            $or: [
              { txHash: { $regex: search, $options: 'i' } },
              { fromAddress: { $regex: search, $options: 'i' } },
              { toAddress: { $regex: search, $options: 'i' } }
            ]
          });
        }

        const query = andConditions.length > 0 ? { $and: andConditions } : {};
        const total = await Transaction.countDocuments(query);
        const transactions = await Transaction.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit);

        return { transactions, total, page: Number(page), limit: Number(limit) };
      } catch (err) {
        console.warn('MongoDB query failed for transactions:', err.message);
      }
    }

    let items = Array.from(memoryTransactions.values());

    if (ownerId) {
      const addrSet = new Set(walletAddresses);
      items = items.filter(
        (t) =>
          String(t.ownerId) === String(ownerId) ||
          addrSet.has(t.fromAddress) ||
          addrSet.has(t.toAddress)
      );
    }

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
      await ensureMongoSeeded();
      try {
        return await Transaction.findOne({ txHash });
      } catch (err) {}
    }
    return memoryTransactions.get(txHash) || null;
  },

  async create(txData) {
    if (isMongoAvailable()) {
      await ensureMongoSeeded();
      return await Transaction.create(txData);
    }

    const memTx = {
      _id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ownerId: null,
      ownerEmail: null,
      ...txData
    };
    memoryTransactions.set(txData.txHash, memTx);
    return memTx;
  },

  async updateStatus(txHash, status, blockNumber = null, feeTRX = 0) {
    if (isMongoAvailable()) {
      try {
        await Transaction.updateOne(
          { txHash },
          { $set: { status, blockNumber, feeTRX, updatedAt: new Date() } }
        );
        return await Transaction.findOne({ txHash });
      } catch (err) {}
    }

    const mem = memoryTransactions.get(txHash);
    if (mem) {
      mem.status = status;
      if (blockNumber) mem.blockNumber = blockNumber;
      if (feeTRX) mem.feeTRX = feeTRX;
      mem.updatedAt = new Date();
    }
    return mem || null;
  }
};

// Audit Log Repository
const auditRepo = {
  async create(entry) {
    const payload = {
      action: entry.action || 'SYSTEM_EVENT',
      category: entry.category || 'SYSTEM',
      actorId: entry.actorId ? String(entry.actorId) : null,
      actorEmail: entry.actorEmail || 'system',
      actorRole: entry.actorRole || 'user',
      target: entry.target || '',
      status: entry.status || 'SUCCESS',
      details: entry.details || '',
      ipAddress: entry.ipAddress || '',
      meta: entry.meta || {}
    };

    if (isMongoAvailable()) {
      try {
        return await AuditLog.create(payload);
      } catch (err) {
        console.warn('MongoDB auditRepo.create failed:', err.message);
      }
    }

    const memEntry = {
      _id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ...payload,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    memoryAuditLogs.unshift(memEntry);
    if (memoryAuditLogs.length > 500) memoryAuditLogs.pop();
    return memEntry;
  },

  async getAll({ page = 1, limit = 50, category, search, actorId } = {}) {
    if (isMongoAvailable()) {
      try {
        const andConditions = [];
        if (category && category !== 'ALL') andConditions.push({ category });
        if (actorId) andConditions.push({ actorId: String(actorId) });
        if (search) {
          andConditions.push({
            $or: [
              { action: { $regex: search, $options: 'i' } },
              { actorEmail: { $regex: search, $options: 'i' } },
              { target: { $regex: search, $options: 'i' } },
              { details: { $regex: search, $options: 'i' } }
            ]
          });
        }
        const query = andConditions.length > 0 ? { $and: andConditions } : {};
        const total = await AuditLog.countDocuments(query);
        const logs = await AuditLog.find(query)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit);
        return { logs, total, page: Number(page), limit: Number(limit) };
      } catch (err) {
        console.warn('MongoDB auditRepo.getAll failed:', err.message);
      }
    }

    let items = [...memoryAuditLogs];
    if (category && category !== 'ALL') items = items.filter((l) => l.category === category);
    if (actorId) items = items.filter((l) => String(l.actorId) === String(actorId));
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (l) =>
          l.action?.toLowerCase().includes(q) ||
          l.actorEmail?.toLowerCase().includes(q) ||
          l.target?.toLowerCase().includes(q) ||
          l.details?.toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = items.length;
    const startIndex = (page - 1) * limit;
    return {
      logs: items.slice(startIndex, startIndex + limit),
      total,
      page: Number(page),
      limit: Number(limit)
    };
  }
};

module.exports = {
  userRepo,
  walletRepo,
  transactionRepo,
  auditRepo,
  isMongoAvailable,
  ensureMongoSeeded
};
