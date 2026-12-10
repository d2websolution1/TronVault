const { TronWeb } = require('tronweb');
const dotenv = require('dotenv');
dotenv.config();

const NETWORKS = {
  nile: {
    name: 'Nile Testnet',
    fullHost: 'https://nile.trongrid.io',
    usdtContract: 'TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj',
    explorer: 'https://nile.tronscan.org',
    faucetUrl: 'https://nileex.io/join/getJoinPage'
  },
  shasta: {
    name: 'Shasta Testnet',
    fullHost: 'https://api.shasta.trongrid.io',
    usdtContract: 'TG3XXyExBkPp9nzdajDZsozEu4B5U2U2L7',
    explorer: 'https://shasta.tronscan.org',
    faucetUrl: 'https://www.trongrid.io/faucet'
  },
  mainnet: {
    name: 'TRON Mainnet',
    fullHost: 'https://api.trongrid.io',
    usdtContract: 'TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6',
    explorer: 'https://tronscan.org',
    faucetUrl: null
  }
};

let currentNetworkKey = process.env.TRON_NETWORK || 'nile';

const getNetworkConfig = (networkKey = currentNetworkKey) => {
  return NETWORKS[networkKey] || NETWORKS.nile;
};

const createTronWebInstance = (options = {}) => {
  const net = getNetworkConfig(options.network);
  const fullHost = options.fullHost || process.env.TRON_FULL_HOST || net.fullHost;
  const privateKey = options.privateKey || process.env.HOT_WALLET_PRIVATE_KEY || false;

  const headers = {};
  const apiKey = options.apiKey || process.env.TRONGRID_API_KEY;
  if (apiKey) {
    headers['TRON-PRO-API-KEY'] = apiKey;
  }

  const tronWeb = new TronWeb({
    fullHost,
    headers,
    privateKey: privateKey ? privateKey.replace(/^0x/, '') : undefined
  });

  return tronWeb;
};

// Global default instance
const defaultTronWeb = createTronWebInstance();

module.exports = {
  NETWORKS,
  currentNetworkKey,
  getNetworkConfig,
  createTronWebInstance,
  defaultTronWeb,
  setNetwork: (key) => {
    if (NETWORKS[key]) {
      currentNetworkKey = key;
      return true;
    }
    return false;
  }
};
