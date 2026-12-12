const { userRepo, walletRepo, auditRepo } = require('../utils/dataStore');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { generateTronWallet } = require('../utils/tronWebHelper');
const { getNetworkConfig } = require('../config/tron');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

const getClientIp = (req) =>
  req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '';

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

    await auditRepo.create({
      action: 'USER_REGISTERED',
      category: 'AUTH',
      actorId: createdUser._id,
      actorEmail: createdUser.email,
      actorRole: createdUser.role,
      target: generated.address,
      status: 'SUCCESS',
      details: `New account registered with auto-provisioned wallet ${generated.address}`,
      ipAddress: getClientIp(req)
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
      await auditRepo.create({
        action: 'LOGIN_FAILED',
        category: 'AUTH',
        actorEmail: String(loginId).toLowerCase(),
        status: 'WARNING',
        details: `Failed login attempt for "${loginId}"`,
        ipAddress: getClientIp(req)
      });
      return res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
    }

    if (requireAdminRole && user.role !== 'admin') {
      await auditRepo.create({
        action: 'ADMIN_LOGIN_DENIED',
        category: 'AUTH',
        actorId: user._id,
        actorEmail: user.email,
        actorRole: user.role,
        status: 'WARNING',
        details: `Non-admin account attempted /admin login`,
        ipAddress: getClientIp(req)
      });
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
      phone: user.phone || '',
      loginAlertsEnabled: user.loginAlertsEnabled ?? true,
      twoFactorEnabled: user.twoFactorEnabled ?? false,
      walletAddress: user.walletAddress || '',
      isActive: user.isActive,
      createdAt: user.createdAt
    };

    const token = signToken({
      id: String(user._id),
      email: user.email,
      role: user.role
    });

    await auditRepo.create({
      action: user.role === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
      category: 'AUTH',
      actorId: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      status: 'SUCCESS',
      details: `${user.role === 'admin' ? 'Administrator' : 'User'} signed in`,
      ipAddress: getClientIp(req)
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

// PUT /api/auth/profile - Update current user's profile and security preferences
const updateProfile = async (req, res) => {
  try {
    const { name, phone, loginAlertsEnabled, twoFactorEnabled, walletAddress } = req.body;
    const updates = {};
    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
      }
      updates.name = name;
    }
    if (phone !== undefined) updates.phone = phone;
    if (loginAlertsEnabled !== undefined) updates.loginAlertsEnabled = loginAlertsEnabled;
    if (twoFactorEnabled !== undefined) updates.twoFactorEnabled = twoFactorEnabled;
    if (walletAddress !== undefined) updates.walletAddress = walletAddress;

    const updated = await userRepo.updateUser(req.user.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await auditRepo.create({
      action: 'PROFILE_UPDATED',
      category: 'AUTH',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      status: 'SUCCESS',
      details: `Updated profile/security settings`,
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, message: 'Profile & security settings updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/auth/change-password - Change current user's password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 6 chars) are required.'
      });
    }

    const user = await userRepo.findById(req.user.id, true);
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = hashPassword(newPassword);
    await userRepo.updatePassword(req.user.id, newHash);

    await auditRepo.create({
      action: 'PASSWORD_CHANGED',
      category: 'AUTH',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      status: 'SUCCESS',
      details: 'Password updated by account owner',
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/auth/my-audit - Get authenticated user's own recent activity logs
const getMyAuditLogs = async (req, res) => {
  try {
    const result = await auditRepo.getAll({ actorId: req.user.id, limit: 25 });
    res.json({ success: true, data: result.logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/auth/users/:id - Admin only: update user status or role
const updateUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, role } = req.body;

    if (String(id) === String(req.user.id) && isActive === false) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own active admin account.' });
    }

    const updated = await userRepo.updateUser(id, { isActive, role });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await auditRepo.create({
      action: 'USER_UPDATED',
      category: 'ADMIN',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: updated.email,
      status: 'SUCCESS',
      details: `Updated user ${updated.email} (active=${updated.isActive}, role=${updated.role})`,
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, message: 'User account updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  listUsers,
  updateProfile,
  changePassword,
  getMyAuditLogs,
  updateUserByAdmin
};
