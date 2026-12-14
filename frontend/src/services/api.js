import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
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

// Auth & Profile APIs
export const registerUser = (data) => api.post('/auth/register', data).then((res) => res.data);
export const loginUser = (data) => api.post('/auth/login', data).then((res) => res.data);
export const getMe = () => api.get('/auth/me').then((res) => res.data);
export const updateProfile = (data) => api.put('/auth/profile', data).then((res) => res.data);
export const changePassword = (data) => api.put('/auth/change-password', data).then((res) => res.data);
export const getMyAuditLogs = () => api.get('/auth/my-audit').then((res) => res.data);
export const getRegisteredUsers = () => api.get('/auth/users').then((res) => res.data);
export const updateUserByAdmin = (id, data) => api.patch(`/auth/users/${id}`, data).then((res) => res.data);

// Dashboard, Monitor & Audit APIs
export const getDashboardStats = (range = '30d') =>
  api.get('/admin/dashboard', { params: { range } }).then((res) => res.data);
export const getAuditLogs = (params) => api.get('/admin/audit-logs', { params }).then((res) => res.data);
export const getSystemMonitor = () => api.get('/admin/monitor').then((res) => res.data);
export const addAdminFunds = (data) => api.post('/admin/add-funds', data).then((res) => res.data);

export const getWallets = () => api.get('/wallets').then((res) => res.data);
export const generateWallet = (data) => api.post('/wallets/generate', data).then((res) => res.data);
export const importWallet = (data) => api.post('/wallets/import', data).then((res) => res.data);
export const syncWallet = (address) => api.post(`/wallets/${address}/sync`).then((res) => res.data);
export const syncWalletTransactions = (address) =>
  api.post(`/wallets/${address}/sync-transactions`).then((res) => res.data);
export const syncAllWallets = () => api.post('/wallets/sync-all').then((res) => res.data);
export const deleteWallet = (address) => api.delete(`/wallets/${address}`).then((res) => res.data);

export const getTransactions = (params) => api.get('/transactions', { params }).then((res) => res.data);
export const getTransactionByHash = (txHash) => api.get(`/transactions/${txHash}`).then((res) => res.data);

export const transferUsdt = (data) => api.post('/tron/transfer', data).then((res) => res.data);
export const recordExternalTx = (data) => api.post('/tron/record-external-tx', data).then((res) => res.data);
export const checkAddress = (address) => api.get(`/tron/check-address/${address}`).then((res) => res.data);
export const getNetworkInfo = () => api.get('/tron/network').then((res) => res.data);
export const getTrxPrice = () => api.get('/tron/price').then((res) => res.data);
export const switchNetwork = (network) => api.post('/tron/network', { network }).then((res) => res.data);

// Fund & Payout Requests APIs
export const getFundRequests = (status = 'ALL') =>
  api.get('/requests', { params: { status } }).then((res) => res.data);
export const createFundRequest = (data) => api.post('/requests', data).then((res) => res.data);
export const approveFundRequest = (id, data) => api.post(`/requests/${id}/approve`, data).then((res) => res.data);
export const rejectFundRequest = (id, data) => api.post(`/requests/${id}/reject`, data).then((res) => res.data);

// Simulator APIs
export const simulateDeposit = (data) => api.post('/simulator/deposit', data).then((res) => res.data);
export const simulateWithdrawal = (data) => api.post('/simulator/withdrawal', data).then((res) => res.data);
export const simulateFaucet = (data) => api.post('/simulator/faucet', data).then((res) => res.data);
export const simulateBatch = (data) => api.post('/simulator/batch', data).then((res) => res.data);

export default api;
