const axios = require('axios');
const { defaultTronWeb, createTronWebInstance, getNetworkConfig } = require('../config/tron');
const trc20Abi = require('./trc20Abi');

// Decimals for USDT on TRON (6 decimals: 1 USDT = 1,000,000 units)
const USDT_DECIMALS = 6;

/**
 * Validate TRON base58 address
 */
const isValidTronAddress = (address) => {
  if (!address || typeof address !== 'string') return false;
  try {
    return defaultTronWeb.isAddress(address);
  } catch (err) {
    return false;
  }
};

/**
 * Generate a new random TRON TRC-20 compatible keypair
 */
const generateTronWallet = async () => {
  const account = await defaultTronWeb.createAccount();
  return {
    address: account.address.base58,
    hexAddress: account.address.hex,
    privateKey: account.privateKey,
    publicKey: account.publicKey
  };
};

/**
 * Get native TRX balance for an address
 */
const getTrxBalance = async (address, tronWebInstance = defaultTronWeb) => {
  try {
    if (!isValidTronAddress(address)) return 0;
    const sunBalance = await tronWebInstance.trx.getBalance(address);
    return Number(sunBalance) / 1e6;
  } catch (err) {
    console.error(`Error fetching TRX balance for ${address}:`, err.message);
    return 0;
  }
};

/**
 * Get TRC20 USDT token balance for an address
 */
const getUsdtBalance = async (address, contractAddress = null, tronWebInstance = defaultTronWeb) => {
  try {
    if (!isValidTronAddress(address)) return 0;
    const net = getNetworkConfig();
    const tokenContractAddr = contractAddress || process.env.USDT_CONTRACT_ADDRESS || net.usdtContract;

    const contract = await tronWebInstance.contract(trc20Abi, tokenContractAddr);
    const rawBalance = await contract.balanceOf(address).call();

    // Raw balance in units (6 decimals)
    const rawStr = rawBalance.toString();
    const usdtBalance = Number(rawStr) / Math.pow(10, USDT_DECIMALS);
    return parseFloat(usdtBalance.toFixed(6));
  } catch (err) {
    console.error(`Error fetching USDT balance for ${address}:`, err.message);
    return 0;
  }
};

/**
 * Send real TRC20 USDT transfer using sender's private key
 */
const transferTrc20Usdt = async ({
  fromPrivateKey,
  toAddress,
  amount,
  contractAddress = null,
  feeLimitSun = 100000000 // 100 TRX fee limit default
}) => {
  if (!fromPrivateKey) {
    throw new Error('Sender private key is required for genuine on-chain transfer');
  }
  if (!isValidTronAddress(toAddress)) {
    throw new Error('Invalid TRON destination address');
  }
  if (!amount || Number(amount) <= 0) {
    throw new Error('Transfer amount must be greater than 0');
  }

  const net = getNetworkConfig();
  const tokenContractAddr = contractAddress || process.env.USDT_CONTRACT_ADDRESS || net.usdtContract;

  // Initialize TronWeb with the sender's private key
  const senderTronWeb = createTronWebInstance({ privateKey: fromPrivateKey });
  const senderAddress = senderTronWeb.defaultAddress.base58;

  // Verify TRX balance for gas / energy fees
  const trxBalance = await getTrxBalance(senderAddress, senderTronWeb);
  if (trxBalance < 5) {
    console.warn(`[Warning] Sender ${senderAddress} TRX balance is low (${trxBalance} TRX). May need energy/TRX for fee.`);
  }

  // Convert USDT to smallest unit (e.g. 10 USDT = 10 * 10^6 = 10,000,000)
  const tokenUnits = BigInt(Math.round(Number(amount) * Math.pow(10, USDT_DECIMALS)));

  // Load contract and execute transfer
  const contract = await senderTronWeb.contract(trc20Abi, tokenContractAddr);
  const txHash = await contract.transfer(toAddress, tokenUnits.toString()).send({
    feeLimit: feeLimitSun
  });

  return {
    success: true,
    txHash,
    fromAddress: senderAddress,
    toAddress,
    amount: Number(amount),
    contractAddress: tokenContractAddr,
    network: net.name,
    explorerUrl: `${net.explorer}/#/transaction/${txHash}`
  };
};

/**
 * Fetch detailed transaction information from TRON blockchain
 */
const getTransactionDetails = async (txId, tronWebInstance = defaultTronWeb) => {
  try {
    const txInfo = await tronWebInstance.trx.getTransactionInfo(txId);
    const txData = await tronWebInstance.trx.getTransaction(txId);

    const isConfirmed = txInfo && txInfo.receipt && txInfo.receipt.result === 'SUCCESS';
    const isFailed = txInfo && txInfo.receipt && txInfo.receipt.result && txInfo.receipt.result !== 'SUCCESS';

    return {
      txId,
      confirmed: isConfirmed,
      failed: isFailed,
      status: isConfirmed ? 'CONFIRMED' : (isFailed ? 'FAILED' : 'PENDING'),
      blockNumber: txInfo ? txInfo.blockNumber : null,
      blockTimeStamp: txInfo ? txInfo.blockTimeStamp : (txData ? txData.raw_data.timestamp : null),
      fee: txInfo ? (txInfo.fee || 0) / 1e6 : 0, // fee in TRX
      energyUsage: txInfo && txInfo.receipt ? txInfo.receipt.energy_usage_total : 0,
      netUsage: txInfo && txInfo.receipt ? txInfo.receipt.net_usage : 0,
      contractResult: txInfo ? txInfo.contractResult : null,
      rawTx: txData
    };
  } catch (err) {
    console.error(`Error fetching tx ${txId}:`, err.message);
    return null;
  }
};

/**
 * Query TRC-20 USDT transfer history from TronGrid v1 REST API
 * Endpoint: GET /v1/accounts/{address}/transactions/trc20
 */
const getTrc20TransactionsFromTronGrid = async (address, limit = 20) => {
  if (!isValidTronAddress(address)) return [];
  const net = getNetworkConfig();
  const baseHost = process.env.TRON_FULL_HOST || net.fullHost;
  const contractAddr = process.env.USDT_CONTRACT_ADDRESS || net.usdtContract;
  const headers = {};
  if (process.env.TRONGRID_API_KEY) {
    headers['TRON-PRO-API-KEY'] = process.env.TRONGRID_API_KEY;
  }

  try {
    const url = `${baseHost}/v1/accounts/${address}/transactions/trc20`;
    const resp = await axios.get(url, {
      params: {
        limit,
        contract_address: contractAddr
      },
      headers,
      timeout: 7000
    });

    const rows = resp.data?.data || [];
    return rows.map((item) => {
      const decimals = Number(item.token_info?.decimals ?? USDT_DECIMALS);
      const amount = Number(item.value || 0) / Math.pow(10, decimals);
      const isIncoming = item.to === address;
      return {
        txHash: item.transaction_id,
        fromAddress: item.from,
        toAddress: item.to,
        amount: parseFloat(amount.toFixed(6)),
        token: item.token_info?.symbol ? `${item.token_info.symbol}-TRC20` : 'USDT-TRC20',
        type: isIncoming ? 'DEPOSIT' : 'WITHDRAWAL',
        status: 'CONFIRMED',
        blockNumber: item.block_timestamp ? Math.floor(item.block_timestamp / 1000) : null,
        feeTRX: 0,
        network: net.name,
        isSimulated: false,
        explorerUrl: `${net.explorer}/#/transaction/${item.transaction_id}`,
        createdAt: item.block_timestamp ? new Date(item.block_timestamp) : new Date()
      };
    });
  } catch (err) {
    console.warn(`TronGrid v1 TRC20 history warning for ${address}:`, err.response?.status || err.message);
    return [];
  }
};

/**
 * Live ping check for TronGrid FullNode RPC & TronScan API
 */
const getChainHealthSnapshot = async () => {
  const net = getNetworkConfig();
  const baseHost = process.env.TRON_FULL_HOST || net.fullHost;
  const headers = {};
  if (process.env.TRONGRID_API_KEY) {
    headers['TRON-PRO-API-KEY'] = process.env.TRONGRID_API_KEY;
  }

  const startRpc = Date.now();
  let rpcOnline = false;
  let blockNumber = null;
  let rpcError = null;

  try {
    const block = await defaultTronWeb.trx.getCurrentBlock();
    rpcOnline = Boolean(block?.block_header?.raw_data?.number);
    blockNumber = block?.block_header?.raw_data?.number || null;
  } catch (err) {
    rpcError = err.message;
  }
  const rpcLatencyMs = Date.now() - startRpc;

  const startV1 = Date.now();
  let tronGridV1Online = false;
  let tronGridV1Status = null;
  try {
    const res = await axios.get(`${baseHost}/v1/blocks/latest/events`, {
      params: { limit: 1 },
      headers,
      timeout: 5000
    });
    tronGridV1Online = res.status === 200;
    tronGridV1Status = res.status;
  } catch (err) {
    tronGridV1Status = err.response?.status || 503;
  }
  const v1LatencyMs = Date.now() - startV1;

  return {
    network: net.name,
    fullHost: baseHost,
    usdtContract: process.env.USDT_CONTRACT_ADDRESS || net.usdtContract,
    hasApiKey: Boolean(process.env.TRONGRID_API_KEY),
    rpc: {
      online: rpcOnline,
      latencyMs: rpcLatencyMs,
      latestBlock: blockNumber,
      error: rpcError
    },
    tronGridV1: {
      online: tronGridV1Online,
      latencyMs: v1LatencyMs,
      statusCode: tronGridV1Status
    }
  };
};

module.exports = {
  USDT_DECIMALS,
  isValidTronAddress,
  generateTronWallet,
  getTrxBalance,
  getUsdtBalance,
  transferTrc20Usdt,
  getTransactionDetails,
  getTrc20TransactionsFromTronGrid,
  getChainHealthSnapshot
};
