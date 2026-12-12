const express = require('express');
const router = express.Router();
const { getDashboardStats, getAuditLogs, getSystemMonitor } = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/dashboard', requireAuth, getDashboardStats);
router.get('/audit-logs', requireAuth, requireAdmin, getAuditLogs);
router.get('/monitor', requireAuth, requireAdmin, getSystemMonitor);

module.exports = router;
