const express = require('express');
const router = express.Router();
const {
  createRequest,
  getRequests,
  approveAndTransferRequest,
  rejectRequest
} = require('../controllers/requestController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', getRequests);
router.post('/', createRequest);
router.post('/:id/approve', requireAdmin, approveAndTransferRequest);
router.post('/:id/reject', requireAdmin, rejectRequest);

module.exports = router;
