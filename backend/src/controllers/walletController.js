const { walletRepo } = require('../utils/dataStore');
const {
  generateTronWallet,
  isValidTronAddress,
  getTrxBalance,
  getUsdtBalance
} = require('../utils/tronWebHelper');
const { getNetworkConfig } = require('../config/tron');

// GET /api/wallets - List all managed wallets
const getAllWallets = async (req, res) => {
  try {
    const wallets = await walletRepo.getAll();
    res.json({ success: true, count: wallets.length, data: wallets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/wallets/generate - Generate a new TRON TRC-20 wallet
const generateNewWallet = async (req, res) => {
  try {
    const { label, type, notes } = req.body;
    const generated = await generateTronWallet();
    const net = getNetworkConfig();

    const newWallet = await walletRepo.create({
      address: generated.address,
      hexAddress: generated.hexAddress,
      privateKey: generated.privateKey,
      label: label || `TRC20 Wallet ${generated.address.substring(0, 6)}...`,
      type: type || 'DEPOSIT',
      balanceUSDT: 0,
      balanceTRX: 0,
      network: net.name,
      notes: notes || 'Generated via TRON Admin Dashboard'
    });

    res.status(201).json({
      success: true,
      message: 'New TRON TRC-20 wallet generated successfully',
      data: {
        address: newWallet.address,
        hexAddress: newWallet.hexAddress,
        label: newWallet.label,
        type: newWallet.type,
        balanceUSDT: newWallet.balanceUSDT,
        balanceTRX: newWallet.balanceTRX,
        network: newWallet.network,
        privateKey: generated.privateKey // Returned on creation for backup
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/wallets/import - Import existing TRON wallet address
const importWallet = async (req, res) => {
  try {
    const { address, label, type, notes } = req.body;
    if (!isValidTronAddress(address)) {
      return res.status(400).json({ success: false, message: 'Invalid TRON address format (Must be valid base58 address starting with T)' });
    }

    const existing = await walletRepo.findByAddress(address);
    if (existing) {
      return res.status(400).json({ success: false, message: 'This wallet address is already registered in the dashboard' });
    }

    const net = getNetworkConfig();
    const trxBal = await getTrxBalance(address);
    const usdtBal = await getUsdtBalance(address);

    const saved = await walletRepo.create({
      address,
      label: label || `Imported Wallet ${address.substring(0, 6)}`,
      type: type || 'USER_MANAGED',
      balanceUSDT: usdtBal,
      balanceTRX: trxBal,
      network: net.name,
      notes: notes || 'Imported via Admin Panel'
    });

    res.status(201).json({ success: true, message: 'Wallet imported successfully', data: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/wallets/:address/sync - Sync live balance from TRON blockchain
const syncWalletBalance = async (req, res) => {
  try {
    const { address } = req.params;
    if (!isValidTronAddress(address)) {
      return res.status(400).json({ success: false, message: 'Invalid TRON address' });
    }

    const trxBal = await getTrxBalance(address);
    const usdtBal = await getUsdtBalance(address);

    const updated = await walletRepo.updateBalance(address, {
      balanceTRX: trxBal,
      balanceUSDT: usdtBal
    });

    res.json({
      success: true,
      message: 'Wallet balance synchronized from TRON network',
      data: {
        address,
        balanceTRX: trxBal,
        balanceUSDT: usdtBal,
        lastSyncedAt: new Date()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/wallets/sync-all - Sync all wallets
const syncAllWallets = async (req, res) => {
  try {
    const wallets = await walletRepo.getAll();
    const results = [];

    for (const w of wallets) {
      if (isValidTronAddress(w.address)) {
        try {
          const trxBal = await getTrxBalance(w.address);
          const usdtBal = await getUsdtBalance(w.address);
          await walletRepo.updateBalance(w.address, {
            balanceTRX: trxBal,
            balanceUSDT: usdtBal
          });
          results.push({ address: w.address, trxBal, usdtBal, status: 'synced' });
        } catch (e) {
          results.push({ address: w.address, status: 'error', error: e.message });
        }
      }
    }

    const updatedWallets = await walletRepo.getAll();
    res.json({ success: true, message: 'All wallets synced', data: updatedWallets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/wallets/:address - Remove wallet
const deleteWallet = async (req, res) => {
  try {
    const { address } = req.params;
    await walletRepo.delete(address);
    res.json({ success: true, message: `Wallet ${address} deleted from management` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllWallets,
  generateNewWallet,
  importWallet,
  syncWalletBalance,
  syncAllWallets,
  deleteWallet
};
