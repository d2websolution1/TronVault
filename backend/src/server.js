const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');

dotenv.config();

const { connectDB } = require('./config/db');
const { currentNetworkKey, getNetworkConfig } = require('./config/tron');

// Import Route handlers
const authRoutes = require('./routes/authRoutes');
const walletRoutes = require('./routes/walletRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const tronRoutes = require('./routes/tronRoutes');
const simulatorRoutes = require('./routes/simulatorRoutes');
const adminRoutes = require('./routes/adminRoutes');
const requestRoutes = require('./routes/requestRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Ensure MongoDB connection is initialized in serverless environments
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/tron', tronRoutes);
app.use('/api/simulator', simulatorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/requests', requestRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  const net = getNetworkConfig();
  res.json({
    status: 'ONLINE',
    service: 'TRON TRC20 USDT Admin Backend',
    version: '1.0.0',
    network: currentNetworkKey,
    networkName: net.name,
    usdtContract: net.usdtContract,
    timestamp: new Date().toISOString()
  });
});

// Root welcome route
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>TRON TRC20 USDT Admin Server</title></head>
      <body style="font-family: sans-serif; background: #0f172a; color: #f8fafc; padding: 40px; text-align: center;">
        <h1 style="color: #ef4444;">TRON TRC-20 USDT Management & Admin Backend</h1>
        <p style="color: #94a3b8;">Status: Active & Operational</p>
        <p>API Base URL: <code>/api</code></p>
      </body>
    </html>
  `);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Start Server & Connect Database
const startServer = async () => {
  // Connect to MongoDB Atlas or local instance
  await connectDB();

  app.listen(PORT, () => {
    const net = getNetworkConfig();
    console.log(`\n======================================================`);
    console.log(`  TRON TRC-20 USDT ADMIN BACKEND RUNNING             `);
    console.log(`  Port:             http://localhost:${PORT}        `);
    console.log(`  Network:          ${net.name} (${net.fullHost})   `);
    console.log(`  USDT Contract:    ${net.usdtContract}             `);
    console.log(`  Health Check:     http://localhost:${PORT}/api/health `);
    console.log(`======================================================\n`);
  });
};

if (require.main === module && !process.env.VERCEL) {
  startServer();
}

module.exports = app;
