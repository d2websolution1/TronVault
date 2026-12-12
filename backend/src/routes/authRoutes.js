const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  listUsers,
  updateProfile,
  changePassword,
  getMyAuditLogs,
  updateUserByAdmin
} = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateProfile);
router.put('/change-password', requireAuth, changePassword);
router.get('/my-audit', requireAuth, getMyAuditLogs);
router.get('/users', requireAuth, requireAdmin, listUsers);
router.patch('/users/:id', requireAuth, requireAdmin, updateUserByAdmin);

module.exports = router;
