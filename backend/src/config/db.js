const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tron_trc20_admin';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[MongoDB] Connected successfully to: ${conn.connection.host} (${conn.connection.name})`);
  } catch (error) {
    console.warn(`[MongoDB Warning] Could not connect to MongoDB at "${uri}".`);
    console.warn(`[MongoDB Warning] Error: ${error.message}`);
    console.warn(`[MongoDB Warning] Please verify your MongoDB Atlas URI or local MongoDB service in backend/.env`);
    console.warn(`[MongoDB Warning] The server will still run and provide simulator & live TronWeb features!`);
    isConnected = false;
  }
};

const getDBStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || 'Disconnected',
  name: mongoose.connection.name || 'none'
});

module.exports = { connectDB, getDBStatus };
