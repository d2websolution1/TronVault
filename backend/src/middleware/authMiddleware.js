const { verifyToken } = require('../utils/auth');
const { userRepo, isMongoAvailable } = require('../utils/dataStore');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const attachUserFromToken = async (req) => {
  const token = extractBearerToken(req);
  if (!token) return null;

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;

  let user = await userRepo.findById(decoded.id);
  if (!user && decoded.email) {
    user = await userRepo.findByEmail(decoded.email);
  }

  // If MongoDB is temporarily unavailable on a cold container but the JWT signature is valid,
  // preserve the authenticated session instead of falsely logging the user out.
  if (!user && !isMongoAvailable() && decoded.email) {
    return {
      id: String(decoded.id),
      name: decoded.name || decoded.email.split('@')[0],
      email: decoded.email,
      role: decoded.role || 'user',
      walletAddress: ''
    };
  }

  if (!user || user.isActive === false) return null;

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    walletAddress: user.walletAddress || ''
  };
};

/**
 * Require valid authenticated user
 */
const requireAuth = async (req, res, next) => {
  try {
    const user = await attachUserFromToken(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in or create an account.'
      });
    }
    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired session token' });
  }
};

/**
 * Attach user if token is valid, otherwise allow request as guest
 */
const optionalAuth = async (req, res, next) => {
  try {
    req.user = await attachUserFromToken(req);
  } catch (err) {
    req.user = null;
  }
  next();
};

/**
 * Require administrator role
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Administrator access required for this action.'
    });
  }
  next();
};

module.exports = {
  requireAuth,
  optionalAuth,
  requireAdmin
};
