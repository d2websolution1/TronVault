const { transactionRepo, walletRepo, auditRepo } = require('../utils/dataStore');
const { getNetworkConfig } = require('../config/tron');

// Helper to generate realistic 64-char hex TRON transaction hash
const generateMockTxHash = () => {
  const chars = '0123456789abcdef';
  let hash = '';
  for (let i = 0; i < 64; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
};

// POST /api/simulator/deposit - Simulate incoming USDT TRC20 Deposit
const simulateDeposit = async (req, res) => {
  try {
    const { targetAddress, amount, senderAddress } = req.body;
    if (!targetAddress) {
      return res.status(400).json({ success: false, message: 'Target wallet address is required' });
    }
    const depositAmount = Number(amount) || 1000.00;
    const net = getNetworkConfig();
    const txHash = generateMockTxHash();

    // Check if target wallet exists in DB, verify ownership and update its balance
    const wallet = await walletRepo.findByAddress(targetAddress);
    if (wallet) {
      if (req.user.role !== 'admin' && String(wallet.ownerId) !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You do not have permission to simulate on this wallet' });
      }
      const newBal = (wallet.balanceUSDT || 0) + depositAmount;
      await walletRepo.updateBalance(targetAddress, { balanceUSDT: newBal });
    }

    const tx = await transactionRepo.create({
      txHash,
      fromAddress: senderAddress || 'TMockSenderAddress99XyZ123456789ABCDEF',
      toAddress: targetAddress,
      amount: depositAmount,
      token: 'USDT-TRC20',
      type: 'DEPOSIT',
      status: 'CONFIRMED',
      blockNumber: Math.floor(49800000 + Math.random() * 50000),
      feeTRX: 13.5 + Math.random() * 2,
      network: `${net.name} (Simulated)`,
      isSimulated: true,
      explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: 'Simulated Incoming TRC20 USDT Deposit' }
    });

    await auditRepo.create({
      action: 'SIMULATOR_DEPOSIT',
      category: 'SIMULATOR',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: targetAddress,
      status: 'SUCCESS',
      details: `Simulated +${depositAmount} USDT deposit`
    });

    res.status(201).json({
      success: true,
      message: `Simulated deposit of ${depositAmount} USDT to ${targetAddress} completed!`,
      data: tx
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/simulator/withdrawal - Simulate outgoing USDT Withdrawal
const simulateWithdrawal = async (req, res) => {
  try {
    const { sourceAddress, recipientAddress, amount } = req.body;
    if (!sourceAddress || !recipientAddress) {
      return res.status(400).json({ success: false, message: 'Source and recipient addresses are required' });
    }

    const withdrawalAmount = Number(amount) || 500.00;
    const net = getNetworkConfig();
    const txHash = generateMockTxHash();

    const wallet = await walletRepo.findByAddress(sourceAddress);
    if (wallet) {
      if (req.user.role !== 'admin' && String(wallet.ownerId) !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You do not have permission to withdraw from this wallet' });
      }
      if ((wallet.balanceUSDT || 0) < withdrawalAmount) {
        return res.status(400).json({
          success: false,
          message: `Insufficient balance! Wallet has ${wallet.balanceUSDT} USDT, attempted to withdraw ${withdrawalAmount} USDT.`
        });
      }
      const newBal = (wallet.balanceUSDT || 0) - withdrawalAmount;
      await walletRepo.updateBalance(sourceAddress, { balanceUSDT: newBal });
    }

    // Credit recipient wallet if tracked in DB (e.g. Admin -> User or User -> User internal transfer)
    const recipientWallet = await walletRepo.findByAddress(recipientAddress);
    if (recipientWallet && recipientAddress !== sourceAddress) {
      await walletRepo.updateBalance(recipientAddress, {
        balanceUSDT: (recipientWallet.balanceUSDT || 0) + withdrawalAmount
      });
    }

    const tx = await transactionRepo.create({
      txHash,
      fromAddress: sourceAddress,
      toAddress: recipientAddress,
      amount: withdrawalAmount,
      token: 'USDT-TRC20',
      type: 'WITHDRAWAL',
      status: 'CONFIRMED',
      blockNumber: Math.floor(49800000 + Math.random() * 50000),
      feeTRX: 27.20,
      network: `${net.name} (Simulated)`,
      isSimulated: true,
      explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: 'Simulated Outgoing TRC20 USDT Withdrawal' }
    });

    await auditRepo.create({
      action: 'SIMULATOR_WITHDRAWAL',
      category: 'SIMULATOR',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: recipientAddress,
      status: 'SUCCESS',
      details: `Simulated -${withdrawalAmount} USDT withdrawal from ${sourceAddress}`
    });

    res.status(201).json({
      success: true,
      message: `Simulated withdrawal of ${withdrawalAmount} USDT processed successfully!`,
      data: tx
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/simulator/faucet - Top up wallet with testnet TRX & USDT
const simulateFaucet = async (req, res) => {
  try {
    const { targetAddress, amountUSDT = 5000, amountTRX = 200 } = req.body;
    if (!targetAddress) {
      return res.status(400).json({ success: false, message: 'Target address is required' });
    }

    const wallet = await walletRepo.findByAddress(targetAddress);
    let newUsdt = amountUSDT;
    let newTrx = amountTRX;

    if (wallet) {
      if (req.user.role !== 'admin' && String(wallet.ownerId) !== req.user.id) {
        return res.status(403).json({ success: false, message: 'You do not have permission to fund this wallet' });
      }
      newUsdt = (wallet.balanceUSDT || 0) + Number(amountUSDT);
      newTrx = (wallet.balanceTRX || 0) + Number(amountTRX);
      await walletRepo.updateBalance(targetAddress, {
        balanceUSDT: newUsdt,
        balanceTRX: newTrx
      });
    }

    const txHash = generateMockTxHash();
    const net = getNetworkConfig();

    const tx = await transactionRepo.create({
      txHash,
      fromAddress: 'TRON_TESTNET_FAUCET_POOL',
      toAddress: targetAddress,
      amount: Number(amountUSDT),
      token: 'USDT-TRC20',
      type: 'DEPOSIT',
      status: 'CONFIRMED',
      blockNumber: Math.floor(49800000 + Math.random() * 50000),
      feeTRX: 0,
      network: `${net.name} (Faucet)`,
      isSimulated: true,
      explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: `Faucet grant: ${amountUSDT} USDT + ${amountTRX} TRX` }
    });

    await auditRepo.create({
      action: 'SIMULATOR_FAUCET',
      category: 'SIMULATOR',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: targetAddress,
      status: 'SUCCESS',
      details: `Claimed testnet faucet (+${amountUSDT} USDT, +${amountTRX} TRX)`
    });

    res.json({
      success: true,
      message: `Faucet funded ${targetAddress} with ${amountUSDT} USDT and ${amountTRX} TRX!`,
      data: {
        targetAddress,
        balanceUSDT: newUsdt,
        balanceTRX: newTrx,
        tx
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/simulator/batch-generate - Generate realistic sample transaction stream
const simulateBatchTransactions = async (req, res) => {
  try {
    const count = Math.min(10, Math.max(1, Number(req.body.count) || 5));
    const scope = req.user.role === 'admin' ? {} : { ownerId: req.user.id };
    const wallets = await walletRepo.getAll(scope);
    if (wallets.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Create or import at least one real wallet first before running batch simulation.'
      });
    }
    const targetAddress = wallets[0].address;
    const net = getNetworkConfig();

    const generated = [];
    const types = ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'];

    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const amount = Math.floor(100 + Math.random() * 4900);
      const txHash = generateMockTxHash();

      const tx = await transactionRepo.create({
        txHash,
        fromAddress: type === 'DEPOSIT' ? 'TMockUser' + Math.floor(Math.random() * 9999) : targetAddress,
        toAddress: type === 'DEPOSIT' ? targetAddress : 'TMockRecipient' + Math.floor(Math.random() * 9999),
        amount,
        token: 'USDT-TRC20',
        type,
        status: Math.random() > 0.08 ? 'CONFIRMED' : 'FAILED',
        blockNumber: Math.floor(49800000 + Math.random() * 50000),
        feeTRX: +(12 + Math.random() * 15).toFixed(2),
        network: `${net.name} (Batch Simulator)`,
        isSimulated: true,
        explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
        ownerId: req.user.id,
        ownerEmail: req.user.email,
        meta: { note: `Simulated transaction batch item #${i + 1}` }
      });
      generated.push(tx);
    }

    res.json({
      success: true,
      message: `Successfully generated ${count} simulated TRC20 transactions`,
      data: generated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  simulateDeposit,
  simulateWithdrawal,
  simulateFaucet,
  simulateBatchTransactions
};
