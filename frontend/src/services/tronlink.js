// TronLink Browser Extension Integration Helper

// TRC20 minimal ABI for transfer & balanceOf
const TRC20_ABI = [
  {
    "constant": true,
    "inputs": [{ "name": "who", "type": "address" }],
    "name": "balanceOf",
    "outputs": [{ "name": "", "type": "uint256" }],
    "type": "function"
  },
  {
    "constant": false,
    "inputs": [
      { "name": "_to", "type": "address" },
      { "name": "_value", "type": "uint256" }
    ],
    "name": "transfer",
    "outputs": [{ "name": "", "type": "bool" }],
    "type": "function"
  }
];

export const isTronLinkInstalled = () => {
  return typeof window !== 'undefined' && Boolean(window.tronWeb || window.tronLink);
};

export const connectTronLink = async () => {
  if (!isTronLinkInstalled()) {
    throw new Error('TronLink extension not detected. Please install TronLink from the Chrome Web Store.');
  }

  try {
    let tronWeb = window.tronWeb;

    // Trigger TronLink connection prompt if available
    if (window.tronLink && window.tronLink.request) {
      const res = await window.tronLink.request({ method: 'tron_requestAccounts' });
      if (res.code === 200 || res.code === 4001) {
        tronWeb = window.tronWeb;
      }
    }

    if (!tronWeb || !tronWeb.defaultAddress || !tronWeb.defaultAddress.base58) {
      throw new Error('Please unlock your TronLink wallet and approve connection.');
    }

    const address = tronWeb.defaultAddress.base58;
    const trxSun = await tronWeb.trx.getBalance(address);
    const balanceTRX = (Number(trxSun) / 1e6).toFixed(4);

    return {
      connected: true,
      address,
      balanceTRX,
      node: tronWeb.fullNode?.host || 'TRON Network'
    };
  } catch (err) {
    throw new Error(err.message || 'Failed to connect TronLink');
  }
};

export const getTronLinkUsdtBalance = async (contractAddress) => {
  if (!window.tronWeb || !window.tronWeb.defaultAddress?.base58) return '0.00';
  try {
    const address = window.tronWeb.defaultAddress.base58;
    const contract = await window.tronWeb.contract(TRC20_ABI, contractAddress);
    const rawBal = await contract.balanceOf(address).call();
    return (Number(rawBal.toString()) / 1e6).toFixed(4);
  } catch (err) {
    console.warn('Could not read USDT via TronLink:', err.message);
    return '0.00';
  }
};

export const sendUsdtViaTronLink = async (toAddress, amount, contractAddress) => {
  if (!window.tronWeb || !window.tronWeb.defaultAddress?.base58) {
    throw new Error('TronLink is not connected. Please connect first.');
  }

  try {
    const contract = await window.tronWeb.contract(TRC20_ABI, contractAddress);
    const amountInUnits = BigInt(Math.round(Number(amount) * 1e6)).toString();

    // Prompts TronLink popup for user signature and broadcasts
    const txHash = await contract.transfer(toAddress, amountInUnits).send({
      feeLimit: 100000000 // 100 TRX fee limit
    });

    return {
      success: true,
      txHash,
      fromAddress: window.tronWeb.defaultAddress.base58,
      toAddress,
      amount
    };
  } catch (err) {
    throw new Error(err.message || 'TronLink USDT transfer rejected or failed');
  }
};
