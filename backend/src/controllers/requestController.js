const { requestRepo, walletRepo, transactionRepo, auditRepo } = require('../utils/dataStore');
const { isValidTronAddress, transferTrc20Usdt } = require('../utils/tronWebHelper');
const { getNetworkConfig } = require('../config/tron');

const generateTxHash = () => {
  const chars = '0123456789abcdef';
  let h = '';
  for (let i = 0; i < 64; i++) h += chars.charAt(Math.floor(Math.random() * chars.length));
  return h;
};

// POST /api/requests - User submits a USDT Fund / Payout Request to Admin
const createRequest = async (req, res) => {
  try {
    const { requestType = 'TOPUP_REQUEST', sourceAddress = '', targetAddress, amount, note = '' } = req.body;

    if (!targetAddress || !isValidTronAddress(targetAddress)) {
      return res.status(400).json({ success: false, message: 'Valid destination TRON address (T...) is required.' });
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0.' });
    }

    if (requestType === 'WITHDRAWAL_REQUEST') {
      if (!sourceAddress || !isValidTronAddress(sourceAddress)) {
        return res.status(400).json({ success: false, message: 'Valid source wallet address is required for withdrawal requests.' });
      }
      const srcWallet = await walletRepo.findByAddress(sourceAddress);
      if (!srcWallet || (req.user.role !== 'admin' && String(srcWallet.ownerId) !== req.user.id)) {
        return res.status(403).json({ success: false, message: 'Source wallet not found in your account.' });
      }
      if ((srcWallet.balanceUSDT || 0) < amt) {
        return res.status(400).json({
          success: false,
          message: `Insufficient balance (${srcWallet.balanceUSDT} USDT available) for this withdrawal request.`
        });
      }
    }

    const created = await requestRepo.create({
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      requestType,
      sourceAddress,
      targetAddress,
      amount: amt,
      note
    });

    await auditRepo.create({
      action: 'FUND_REQUEST_CREATED',
      category: 'TRANSFER',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: targetAddress,
      status: 'SUCCESS',
      details: `Submitted ${requestType} for ${amt} USDT`
    });

    res.status(201).json({
      success: true,
      message: 'Request submitted to Admin for approval & transfer.',
      data: created
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/requests - List requests (Admin sees all; User sees own)
const getRequests = async (req, res) => {
  try {
    const { status = 'ALL' } = req.query;
    const scope = req.user.role === 'admin' ? { status } : { userId: req.user.id, status };
    const requests = await requestRepo.getAll(scope);
    res.json({ success: true, count: requests.length, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/requests/:id/approve - Admin approves & transfers USDT to user/destination
const approveAndTransferRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { mode = 'platform', fromPrivateKey, txHash: externalTxHash, fromAddress: externalFrom } = req.body;

    const fundReq = await requestRepo.findById(id);
    if (!fundReq) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    if (fundReq.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Request is already ${fundReq.status}.` });
    }

    const net = getNetworkConfig();
    const amt = Number(fundReq.amount);
    let txHash = '';
    let fromAddr = 'ADMIN_PLATFORM_TREASURY';
    let explorerUrl = '';
    let isSimulated = true;
    let modeLabel = 'Admin Platform Transfer';

    if (mode === 'hotwallet') {
      const pk = fromPrivateKey || process.env.HOT_WALLET_PRIVATE_KEY;
      if (!pk) {
        return res.status(400).json({
          success: false,
          message: 'Private key or HOT_WALLET_PRIVATE_KEY is required for on-chain Hot Wallet transfer.'
        });
      }
      const result = await transferTrc20Usdt({
        fromPrivateKey: pk,
        toAddress: fundReq.targetAddress,
        amount: amt
      });
      txHash = result.txHash;
      fromAddr = result.fromAddress;
      explorerUrl = result.explorerUrl;
      isSimulated = false;
      modeLabel = 'Admin Hot Wallet (On-Chain)';
    } else if (mode === 'tronlink') {
      if (!externalTxHash) {
        return res.status(400).json({ success: false, message: 'TronLink transaction hash is required.' });
      }
      txHash = externalTxHash;
      fromAddr = externalFrom || 'Admin TronLink';
      explorerUrl = `${net.explorer}/#/transaction/${txHash}`;
      isSimulated = false;
      modeLabel = 'Admin TronLink (On-Chain)';
    } else {
      txHash = generateTxHash();
      explorerUrl = `${net.explorer}/#/transaction/${txHash}`;
      isSimulated = true;
    }

    // Update wallet balances in DB
    if (fundReq.requestType === 'WITHDRAWAL_REQUEST' && fundReq.sourceAddress) {
      const srcWallet = await walletRepo.findByAddress(fundReq.sourceAddress);
      if (srcWallet) {
        if ((srcWallet.balanceUSDT || 0) < amt) {
          return res.status(400).json({
            success: false,
            message: `User source wallet balance (${srcWallet.balanceUSDT} USDT) is now below requested ${amt} USDT.`
          });
        }
        await walletRepo.updateBalance(fundReq.sourceAddress, {
          balanceUSDT: (srcWallet.balanceUSDT || 0) - amt
        });
      }
    }

    const targetWallet = await walletRepo.findByAddress(fundReq.targetAddress);
    if (targetWallet) {
      await walletRepo.updateBalance(fundReq.targetAddress, {
        balanceUSDT: (targetWallet.balanceUSDT || 0) + amt
      });
    }

    // Record transaction for both Admin ledger and User history
    await transactionRepo.create({
      txHash,
      fromAddress: fundReq.requestType === 'WITHDRAWAL_REQUEST' ? fundReq.sourceAddress || fromAddr : fromAddr,
      toAddress: fundReq.targetAddress,
      amount: amt,
      token: 'USDT-TRC20',
      type: fundReq.requestType === 'WITHDRAWAL_REQUEST' ? 'WITHDRAWAL' : 'DEPOSIT',
      status: 'CONFIRMED',
      feeTRX: 0,
      network: isSimulated ? `${net.name} (Admin Approved)` : net.name,
      isSimulated,
      explorerUrl,
      ownerId: fundReq.userId,
      ownerEmail: fundReq.userEmail,
      meta: {
        note: `${modeLabel}: ${fundReq.note || 'Approved request #' + id}`,
        requestId: String(fundReq._id)
      }
    });

    const updatedReq = await requestRepo.updateStatus(id, {
      status: 'APPROVED',
      txHash,
      explorerUrl,
      transferMode: modeLabel,
      reviewedBy: req.user.email
    });

    await auditRepo.create({
      action: 'REQUEST_APPROVED_TRANSFERRED',
      category: 'ADMIN',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: fundReq.targetAddress,
      status: 'SUCCESS',
      details: `Approved ${fundReq.userEmail}'s request for ${amt} USDT (${modeLabel})`
    });

    res.json({
      success: true,
      message: `Approved and transferred ${amt} USDT to ${fundReq.targetAddress}!`,
      data: updatedReq
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/requests/:id/reject - Admin rejects a pending user request
const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Rejected by administrator' } = req.body;

    const fundReq = await requestRepo.findById(id);
    if (!fundReq) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    if (fundReq.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Request is already ${fundReq.status}.` });
    }

    const updated = await requestRepo.updateStatus(id, {
      status: 'REJECTED',
      rejectionReason: reason,
      reviewedBy: req.user.email
    });

    await auditRepo.create({
      action: 'REQUEST_REJECTED',
      category: 'ADMIN',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: fundReq.userEmail,
      status: 'WARNING',
      details: `Rejected ${fundReq.userEmail}'s ${fundReq.amount} USDT request: ${reason}`
    });

    res.json({ success: true, message: 'Request rejected.', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createRequest,
  getRequests,
  approveAndTransferRequest,
  rejectRequest
};
