const axios = require('axios');
const {
  isValidTronAddress,
  getTrxBalance,
  getUsdtBalance,
  transferTrc20Usdt,
  getTransactionDetails
} = require('../utils/tronWebHelper');
const { transactionRepo, walletRepo, auditRepo } = require('../utils/dataStore');
const { getNetworkConfig, setNetwork, currentNetworkKey } = require('../config/tron');

let cachedTrxPrice = { usd: null, updatedAt: 0 };

// POST /api/tron/transfer - Execute authentic TRC20 USDT Transfer
const transferUsdt = async (req, res) => {
  try {
    const { fromPrivateKey, fromAddress, toAddress, amount, note } = req.body;

    if (!toAddress || !isValidTronAddress(toAddress)) {
      return res.status(400).json({ success: false, message: 'Invalid recipient TRON address' });
    }

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }

    const net = getNetworkConfig();
    const privateKeyToUse =
      fromPrivateKey || (req.user.role === 'admin' ? process.env.HOT_WALLET_PRIVATE_KEY : null);

    if (!privateKeyToUse) {
      return res.status(400).json({
        success: false,
        message: 'Private key is required for direct transfer (or use TronLink Chrome Extension / Testnet Simulator).'
      });
    }

    // Execute genuine on-chain transfer via TronWeb
    const result = await transferTrc20Usdt({
      fromPrivateKey: privateKeyToUse,
      toAddress,
      amount: Number(amount)
    });

    // Record in database
    const savedTx = await transactionRepo.create({
      txHash: result.txHash,
      fromAddress: result.fromAddress,
      toAddress: result.toAddress,
      amount: result.amount,
      token: 'USDT-TRC20',
      type: 'WITHDRAWAL',
      status: 'CONFIRMED',
      feeTRX: 0,
      network: net.name,
      isSimulated: false,
      explorerUrl: result.explorerUrl,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: note || 'On-chain TRC20 USDT transfer' }
    });

    // Deduct / update sender wallet balance if tracked
    const senderWallet = await walletRepo.findByAddress(result.fromAddress);
    if (senderWallet) {
      const newBal = Math.max(0, (senderWallet.balanceUSDT || 0) - Number(amount));
      await walletRepo.updateBalance(result.fromAddress, { balanceUSDT: newBal });
    }

    // Credit recipient wallet balance if tracked in DB (e.g. Admin -> User transfer)
    const recipientWallet = await walletRepo.findByAddress(result.toAddress);
    if (recipientWallet) {
      await walletRepo.updateBalance(result.toAddress, {
        balanceUSDT: (recipientWallet.balanceUSDT || 0) + Number(amount)
      });
    }

    await auditRepo.create({
      action: 'USDT_TRANSFER',
      category: 'TRANSFER',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: result.txHash,
      status: 'SUCCESS',
      details: `Sent ${result.amount} USDT to ${result.toAddress}`
    });

    res.json({
      success: true,
      message: 'TRC20 USDT transfer broadcasted successfully to TRON network',
      data: {
        txHash: result.txHash,
        fromAddress: result.fromAddress,
        toAddress: result.toAddress,
        amount: result.amount,
        explorerUrl: result.explorerUrl,
        transaction: savedTx
      }
    });
  } catch (error) {
    console.error('TRC20 transfer error:', error);
    res.status(500).json({ success: false, message: error.message || 'TRON Blockchain transfer failed' });
  }
};

// POST /api/tron/record-external-tx - Record a transaction performed via TronLink on frontend
const recordExternalTx = async (req, res) => {
  try {
    const { txHash, fromAddress, toAddress, amount, type, status, note } = req.body;
    if (!txHash) {
      return res.status(400).json({ success: false, message: 'Transaction hash is required' });
    }

    const net = getNetworkConfig();
    const existing = await transactionRepo.findByHash(txHash);
    if (existing) {
      return res.json({ success: true, message: 'Transaction already recorded', data: existing });
    }

    const savedTx = await transactionRepo.create({
      txHash,
      fromAddress: fromAddress || 'TronLink User',
      toAddress: toAddress || '',
      amount: Number(amount) || 0,
      token: 'USDT-TRC20',
      type: type || 'TRANSFER',
      status: status || 'CONFIRMED',
      network: net.name,
      isSimulated: false,
      explorerUrl: `${net.explorer}/#/transaction/${txHash}`,
      ownerId: req.user.id,
      ownerEmail: req.user.email,
      meta: { note: note || 'Broadcasted via TronLink Chrome Extension' }
    });

    await auditRepo.create({
      action: 'TRONLINK_TX_RECORDED',
      category: 'TRANSFER',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      target: txHash,
      status: 'SUCCESS',
      details: `Recorded TronLink transfer of ${Number(amount) || 0} USDT`
    });

    res.status(201).json({ success: true, message: 'Transaction saved to history', data: savedTx });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/tron/check-address/:address - Live balance & address validation
const checkAddress = async (req, res) => {
  try {
    const { address } = req.params;
    const isValid = isValidTronAddress(address);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        isValid: false,
        message: 'Invalid TRON address format'
      });
    }

    const [trxBal, usdtBal] = await Promise.all([
      getTrxBalance(address),
      getUsdtBalance(address)
    ]);

    const net = getNetworkConfig();

    res.json({
      success: true,
      isValid: true,
      address,
      balanceTRX: trxBal,
      balanceUSDT: usdtBal,
      network: net.name,
      contractAddress: net.usdtContract,
      explorerUrl: `${net.explorer}/#/address/${address}`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/tron/tx/:txId - Get transaction info from TronGrid
const getTxInfo = async (req, res) => {
  try {
    const { txId } = req.params;
    const info = await getTransactionDetails(txId);
    if (!info) {
      return res.status(404).json({ success: false, message: 'Transaction not found on TRON network' });
    }

    // Update in DB if existing
    if (info.confirmed) {
      await transactionRepo.updateStatus(txId, 'CONFIRMED', info.blockNumber, info.fee);
    } else if (info.failed) {
      await transactionRepo.updateStatus(txId, 'FAILED', info.blockNumber, info.fee);
    }

    res.json({ success: true, data: info });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/tron/network - Get network status & configuration
const getNetworkInfo = (req, res) => {
  const net = getNetworkConfig();
  res.json({
    success: true,
    currentNetwork: currentNetworkKey,
    networkDetails: net,
    supportedNetworks: ['nile', 'shasta', 'mainnet']
  });
};

// POST /api/tron/network - Switch network
const switchNetwork = async (req, res) => {
  const { network } = req.body;
  const switched = setNetwork(network);
  if (!switched) {
    return res.status(400).json({ success: false, message: 'Invalid network. Supported: nile, shasta, mainnet' });
  }
  await auditRepo.create({
    action: 'NETWORK_SWITCHED',
    category: 'ADMIN',
    actorId: req.user.id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    target: network,
    status: 'SUCCESS',
    details: `Switched active TRON network to ${network}`
  });
  res.json({
    success: true,
    message: `Network switched to ${network}`,
    networkDetails: getNetworkConfig(network)
  });
};

// GET /api/tron/price - Live TRX/USDT market price from CoinGecko
const getTrxPrice = async (req, res) => {
  try {
    const now = Date.now();
    if (cachedTrxPrice.usd && now - cachedTrxPrice.updatedAt < 60000) {
      return res.json({ success: true, data: { trxUsd: cachedTrxPrice.usd, source: 'coingecko-cache' } });
    }
    const resp = await axios.get('https://api.coingecko.com/api/v3/simple/price', {
      params: { ids: 'tron', vs_currencies: 'usd' },
      timeout: 4000
    });
    const usd = Number(resp.data?.tron?.usd);
    if (usd > 0) {
      cachedTrxPrice = { usd, updatedAt: now };
      return res.json({ success: true, data: { trxUsd: usd, source: 'coingecko' } });
    }
    res.json({ success: true, data: { trxUsd: cachedTrxPrice.usd || null, source: 'unavailable' } });
  } catch (err) {
    res.json({ success: true, data: { trxUsd: cachedTrxPrice.usd || null, source: 'unavailable' } });
  }
};

module.exports = {
  transferUsdt,
  recordExternalTx,
  checkAddress,
  getTxInfo,
  getNetworkInfo,
  switchNetwork,
  getTrxPrice
};
