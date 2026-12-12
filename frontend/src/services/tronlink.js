// TronLink Browser Extension Integration Helper (tronlink.org TIP-1102 + Legacy Compatible)

const TRC20_ABI = [
  {
    constant: true,
    inputs: [{ name: 'who', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    type: 'function'
  },
  {
    constant: false,
    inputs: [
      { name: '_to', type: 'address' },
      { name: '_value', type: 'uint256' }
    ],
    name: 'transfer',
    outputs: [{ name: '', type: 'bool' }],
    type: 'function'
  }
];

const getProviderTronWeb = () => {
  if (typeof window === 'undefined') return null;
  return window.tron?.tronWeb || window.tronLink?.tronWeb || window.tronWeb || null;
};

export const isTronLinkInstalled = () => {
  return typeof window !== 'undefined' && Boolean(window.tron || window.tronLink || window.tronWeb);
};

export const getTronLinkUsdtBalance = async (contractAddress, customTronWeb = null) => {
  const tronWeb = customTronWeb || getProviderTronWeb();
  if (!tronWeb || !tronWeb.defaultAddress?.base58 || !contractAddress) return '0.00';
  try {
    const address = tronWeb.defaultAddress.base58;
    const contract = await tronWeb.contract(TRC20_ABI, contractAddress);
    const rawBal = await contract.balanceOf(address).call();
    return (Number(rawBal.toString()) / 1e6).toFixed(4);
  } catch (err) {
    console.warn('Could not read USDT via TronLink:', err.message);
    return '0.00';
  }
};

export const connectTronLink = async (contractAddress = null) => {
  if (!isTronLinkInstalled()) {
    throw new Error('TronLink extension not detected. Install TronLink from https://www.tronlink.org/');
  }

  try {
    // Official modern TronLink TIP-1102 method (tronlink.org)
    if (window.tron?.request) {
      await window.tron.request({ method: 'eth_requestAccounts' });
    } else if (window.tronLink?.request) {
      const res = await window.tronLink.request({ method: 'tron_requestAccounts' });
      if (res && res.code === 4001) {
        throw new Error('Connection request rejected by user in TronLink.');
      }
    }

    const tronWeb = getProviderTronWeb();
    if (!tronWeb || !tronWeb.defaultAddress || !tronWeb.defaultAddress.base58) {
      throw new Error('Please unlock your TronLink wallet and approve connection.');
    }

    const address = tronWeb.defaultAddress.base58;
    const trxSun = await tronWeb.trx.getBalance(address);
    const balanceTRX = (Number(trxSun) / 1e6).toFixed(4);
    const balanceUSDT = contractAddress ? await getTronLinkUsdtBalance(contractAddress, tronWeb) : '0.00';

    return {
      connected: true,
      address,
      balanceTRX,
      balanceUSDT,
      node: tronWeb.fullNode?.host || 'TRON Network'
    };
  } catch (err) {
    if (err?.code === 4001) {
      throw new Error('TronLink connection rejected by user.');
    }
    throw new Error(err.message || 'Failed to connect TronLink');
  }
};

export const subscribeTronLinkEvents = (onAccountsChanged, onChainChanged) => {
  if (typeof window === 'undefined' || !window.tron?.on) return () => {};
  const accHandler = (accounts) => onAccountsChanged && onAccountsChanged(accounts);
  const chainHandler = (chain) => onChainChanged && onChainChanged(chain);

  window.tron.on('accountsChanged', accHandler);
  window.tron.on('chainChanged', chainHandler);

  return () => {
    window.tron?.removeListener?.('accountsChanged', accHandler);
    window.tron?.removeListener?.('chainChanged', chainHandler);
  };
};

export const sendUsdtViaTronLink = async (toAddress, amount, contractAddress) => {
  const tronWeb = getProviderTronWeb();
  if (!tronWeb || !tronWeb.defaultAddress?.base58) {
    throw new Error('TronLink is not connected. Please connect your TronLink wallet first.');
  }

  try {
    const contract = await tronWeb.contract(TRC20_ABI, contractAddress);
    const amountInUnits = BigInt(Math.round(Number(amount) * 1e6)).toString();

    const txHash = await contract.transfer(toAddress, amountInUnits).send({
      feeLimit: 100000000 // 100 TRX fee limit
    });

    return {
      success: true,
      txHash,
      fromAddress: tronWeb.defaultAddress.base58,
      toAddress,
      amount
    };
  } catch (err) {
    throw new Error(err.message || 'TronLink USDT transfer rejected or failed');
  }
};
