const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/adminController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/dashboard', requireAuth, getDashboardStats);

module.exports = router;
