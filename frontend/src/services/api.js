import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getDashboardStats = () => api.get('/admin/dashboard').then((res) => res.data);

export const getWallets = () => api.get('/wallets').then((res) => res.data);
export const generateWallet = (data) => api.post('/wallets/generate', data).then((res) => res.data);
export const importWallet = (data) => api.post('/wallets/import', data).then((res) => res.data);
export const syncWallet = (address) => api.post(`/wallets/${address}/sync`).then((res) => res.data);
export const syncAllWallets = () => api.post('/wallets/sync-all').then((res) => res.data);
export const deleteWallet = (address) => api.delete(`/wallets/${address}`).then((res) => res.data);

export const getTransactions = (params) => api.get('/transactions', { params }).then((res) => res.data);
export const getTransactionByHash = (txHash) => api.get(`/transactions/${txHash}`).then((res) => res.data);

export const transferUsdt = (data) => api.post('/tron/transfer', data).then((res) => res.data);
export const recordExternalTx = (data) => api.post('/tron/record-external-tx', data).then((res) => res.data);
export const checkAddress = (address) => api.get(`/tron/check-address/${address}`).then((res) => res.data);
export const getNetworkInfo = () => api.get('/tron/network').then((res) => res.data);
export const switchNetwork = (network) => api.post('/tron/network', { network }).then((res) => res.data);

// Simulator APIs
export const simulateDeposit = (data) => api.post('/simulator/deposit', data).then((res) => res.data);
export const simulateWithdrawal = (data) => api.post('/simulator/withdrawal', data).then((res) => res.data);
export const simulateFaucet = (data) => api.post('/simulator/faucet', data).then((res) => res.data);
export const simulateBatch = (data) => api.post('/simulator/batch', data).then((res) => res.data);

export default api;
