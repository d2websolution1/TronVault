const { userRepo, walletRepo } = require('../utils/dataStore');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { generateTronWallet } = require('../utils/tronWebHelper');
const { getNetworkConfig } = require('../config/tron');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

// POST /api/auth/register - Register a new user and provision a personal TRC-20 wallet
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await userRepo.findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email is already registered.' });
    }

    const passwordHash = hashPassword(password);
    const createdUser = await userRepo.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      walletAddress: ''
    });

    // Provision a dedicated TRON TRC-20 wallet for the new user
    const generated = await generateTronWallet();
    const net = getNetworkConfig();

    const userWallet = await walletRepo.create({
      address: generated.address,
      hexAddress: generated.hexAddress,
      privateKey: generated.privateKey,
      label: `${createdUser.name}'s Primary Wallet`,
      type: 'USER_MANAGED',
      balanceUSDT: 0,
      balanceTRX: 0,
      network: net.name,
      notes: 'Auto-provisioned on user registration',
      ownerId: String(createdUser._id),
      ownerEmail: createdUser.email
    });

    await userRepo.updateWalletAddress(createdUser._id, generated.address);
    const userWithWallet = { ...createdUser, walletAddress: generated.address };

    const token = signToken({
      id: String(createdUser._id),
      email: createdUser.email,
      role: createdUser.role
    });

    res.status(201).json({
      success: true,
      message: 'Account registered and TRC-20 wallet provisioned successfully!',
      data: {
        token,
        user: userWithWallet,
        wallet: {
          address: userWallet.address,
          hexAddress: userWallet.hexAddress,
          label: userWallet.label,
          privateKey: generated.privateKey
        }
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message || 'Registration failed' });
  }
};

// POST /api/auth/login - Authenticate existing user or admin (by email or username)
const login = async (req, res) => {
  try {
    const { email, username, identifier, password, requireAdminRole } = req.body;
    const loginId = identifier || email || username;

    if (!loginId || !password) {
      return res.status(400).json({ success: false, message: 'Username/email and password are required.' });
    }

    const user = await userRepo.findByIdentifier(loginId, true);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
    }

    if (requireAdminRole && user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied. Administrator privileges required.' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ success: false, message: 'This account has been deactivated.' });
    }

    await userRepo.updateLastLogin(user._id);

    const safeUser = {
      _id: user._id,
      name: user.name,
      username: user.username || null,
      email: user.email,
      role: user.role,
      walletAddress: user.walletAddress || '',
      isActive: user.isActive,
      createdAt: user.createdAt
    };

    const token = signToken({
      id: String(user._id),
      email: user.email,
      role: user.role
    });

    res.json({
      success: true,
      message: 'Signed in successfully',
      data: {
        token,
        user: safeUser
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: error.message || 'Login failed' });
  }
};

// GET /api/auth/me - Get authenticated user profile and wallets summary
const getMe = async (req, res) => {
  try {
    const user = await userRepo.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const wallets = await walletRepo.getAll(
      user.role === 'admin' ? {} : { ownerId: String(user._id) }
    );
    res.json({
      success: true,
      data: {
        user,
        walletCount: wallets.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/auth/users - Admin only: list all registered users with wallet summary
const listUsers = async (req, res) => {
  try {
    const [users, wallets] = await Promise.all([userRepo.getAll(), walletRepo.getAll()]);

    const walletsByOwner = new Map();
    wallets.forEach((w) => {
      if (!w.ownerId) return;
      const key = String(w.ownerId);
      if (!walletsByOwner.has(key)) walletsByOwner.set(key, []);
      walletsByOwner.get(key).push(w);
    });

    const enriched = users.map((u) => {
      const userWallets = walletsByOwner.get(String(u._id)) || [];
      const totalUSDT = userWallets.reduce((sum, w) => sum + (Number(w.balanceUSDT) || 0), 0);
      const totalTRX = userWallets.reduce((sum, w) => sum + (Number(w.balanceTRX) || 0), 0);
      return {
        ...u,
        walletCount: userWallets.length,
        totalUSDT: parseFloat(totalUSDT.toFixed(2)),
        totalTRX: parseFloat(totalTRX.toFixed(2))
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  listUsers
};
