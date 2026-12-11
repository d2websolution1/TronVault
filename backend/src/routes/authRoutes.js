const express = require('express');
const router = express.Router();
const { register, login, getMe, listUsers } = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.get('/users', requireAuth, requireAdmin, listUsers);

module.exports = router;
