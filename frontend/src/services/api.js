import axios from 'axios';

const API_BASE = '/api';
const TOKEN_STORAGE_KEY = 'tronvault_auth_token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth APIs
export const registerUser = (data) => api.post('/auth/register', data).then((res) => res.data);
export const loginUser = (data) => api.post('/auth/login', data).then((res) => res.data);
export const getMe = () => api.get('/auth/me').then((res) => res.data);
export const getRegisteredUsers = () => api.get('/auth/users').then((res) => res.data);

// Dashboard & Wallets APIs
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
