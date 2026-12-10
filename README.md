# 🚀 TRON TRC-20 USDT Management & Admin Panel Suite

A production-ready, full-stack TRON blockchain application for managing **TRC-20 USDT**, monitoring real-time deposits and withdrawals, integrating TRON wallets, and running an interactive **Testnet Simulator**.

---

## 🌟 Feature Checklist

| Feature | Functionality |
| :--- | :--- |
| **TRC20 Wallet Integration** | Connect TronLink extension & manage TRON base58 addresses |
| **USDT Transfers** | Genuine TRC-20 transfers via TronWeb & TronLink with gas estimation |
| **Transaction Tracking** | Real-time audit log, status monitoring, and TronScan explorer links |
| **API Integration** | TRON Grid API & TronWeb v6 RPC integration |
| **Multi-Wallet Management** | Generate & import multiple deposit/hot/treasury wallets with live balance sync |
| **Admin Dashboard** | High-level metrics, 7-day volume charts, deposit vs withdrawal ratio |
| **Transaction History** | Searchable & filterable ledger with detailed confirmation modals |
| **Testnet Simulator** | Instant sandbox testing (Faucet, Simulated Deposits & Withdrawals, Batch stress tests) |
| **Database Support** | MongoDB Atlas with seamless zero-downtime cache fallback |

---

## 🛠️ Technology Stack

- **Blockchain**: TRON (Nile Testnet, Shasta Testnet, TRON Mainnet)
- **Token Standard**: TRC-20 (USDT with 6 decimals)
- **Backend**: Node.js & Express.js
- **Frontend**: React.js (Vite, Tailwind CSS, Lucide Icons)
- **Blockchain Libraries**: TronWeb v6 & TronGrid API
- **Database**: MongoDB Atlas / Mongoose (with self-healing fallback)

---

## 📁 Project Architecture

```
Blockchain/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js             # MongoDB Atlas connection & health check
│   │   │   └── tron.js           # TronWeb network configuration (Nile, Shasta, Mainnet)
│   │   ├── controllers/
│   │   │   ├── adminController.js       # Dashboard metrics & 7-day analytics
│   │   │   ├── simulatorController.js   # Testnet simulator & faucet
│   │   │   ├── transactionController.js # Transaction ledger & audit
│   │   │   ├── tronController.js        # On-chain TRC20 transfers & balance lookups
│   │   │   └── walletController.js      # Multi-wallet CRUD & balance sync
│   │   ├── models/
│   │   │   ├── Transaction.js    # Mongoose transaction schema
│   │   │   └── Wallet.js         # Mongoose wallet schema
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── simulatorRoutes.js
│   │   │   ├── transactionRoutes.js
│   │   │   ├── tronRoutes.js
│   │   │   └── walletRoutes.js
│   │   ├── utils/
│   │   │   ├── dataStore.js      # Persistent repo with cache fallback
│   │   │   ├── trc20Abi.js       # Standard TRC-20 contract ABI
│   │   │   └── tronWebHelper.js  # TronWeb wrapper (transfers, balances, address checks)
│   │   └── server.js             # Express application entrypoint
│   ├── .env                      # Environment settings
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DashboardView.jsx        # Analytics, charts, recent transactions
│   │   │   ├── Navbar.jsx               # Header with network selector & TronLink connect
│   │   │   ├── SettingsView.jsx         # Contracts, RPC endpoints, and Atlas setup
│   │   │   ├── Sidebar.jsx              # Navigation menu
│   │   │   ├── SimulatorView.jsx        # Interactive zero-gas testnet simulator
│   │   │   ├── TransactionHistoryView.jsx # Searchable & filterable ledger
│   │   │   ├── TransferView.jsx         # TRC-20 USDT transfer terminal
│   │   │   └── WalletManagerView.jsx    # Multi-wallet generation & QR codes
│   │   ├── services/
│   │   │   ├── api.js                   # Axios HTTP client
│   │   │   └── tronlink.js              # Browser extension provider
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
└── package.json
```

---

## ⚡ Quick Start

### 1. Start the Backend Server

```bash
cd backend
npm run dev
# Or: node src/server.js
```
The backend server runs on `http://localhost:5000`.

### 2. Start the Frontend Admin Panel

In a separate terminal:
```bash
cd frontend
npm run dev
```
The React Admin Panel runs on `http://localhost:3000`.

---

## ⚙️ Configuration (`backend/.env`)

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/tron_admin?retryWrites=true&w=majority

# TRON Network Settings (nile / shasta / mainnet)
TRON_NETWORK=nile
TRON_FULL_HOST=https://nile.trongrid.io
TRONGRID_API_KEY=your_optional_trongrid_api_key

# TRC-20 USDT Contract Addresses:
# Nile Testnet: TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj
# Shasta Testnet: TG3XXyExBkPp9nzdajDZsozEu4B5U2U2L7
# Mainnet: TR7NHqjekKQxGTCi8q8ZY4pL8otSzgjLj6
USDT_CONTRACT_ADDRESS=TXLAQ63Xg1NAzckPwKHvzw7CSEmLMEqcdj

# Optional Backend Hot Wallet for automated withdrawals
HOT_WALLET_PRIVATE_KEY=
```

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Aggregated analytics, 7-day volume, system status |
| `GET` | `/api/wallets` | List all managed TRON wallets |
| `POST` | `/api/wallets/generate` | Generate fresh TRON keypair & store in DB |
| `POST` | `/api/wallets/import` | Register an existing TRON address |
| `POST` | `/api/wallets/:address/sync` | Query live TRX & USDT balances from blockchain |
| `POST` | `/api/wallets/sync-all` | Synchronize balances for all wallets |
| `POST` | `/api/tron/transfer` | Execute authentic TRC-20 USDT transfer |
| `POST` | `/api/tron/record-external-tx`| Log TronLink client-side transaction |
| `GET` | `/api/tron/check-address/:addr`| Validate address & fetch live balance |
| `GET` | `/api/transactions` | Search & filter transaction history |
| `POST` | `/api/simulator/deposit` | Simulate incoming TRC-20 USDT deposit |
| `POST` | `/api/simulator/withdrawal` | Simulate outgoing TRC-20 USDT withdrawal |
| `POST` | `/api/simulator/faucet` | Instant faucet grant (+5,000 USDT / +200 TRX) |
| `POST` | `/api/simulator/batch` | Run stress test burst of transactions |
