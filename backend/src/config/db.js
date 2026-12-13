const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 0 && connectionPromise) {
    connectionPromise = null;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGODB_URI || (!process.env.VERCEL ? 'mongodb://127.0.0.1:27017/tron_trc20_admin' : null);
  if (!uri) {
    console.warn('[MongoDB Warning] MONGODB_URI is not configured. Running with in-memory store.');
    return null;
  }

  connectionPromise = (async () => {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: process.env.VERCEL ? 12000 : 5000,
        connectTimeoutMS: 12000,
        maxPoolSize: 5,
      });
      console.log(`[MongoDB] Connected successfully to: ${conn.connection.host} (${conn.connection.name})`);
      return conn;
    } catch (error) {
      console.warn(`[MongoDB Warning] Could not connect to MongoDB at "${uri}".`);
      console.warn(`[MongoDB Warning] Error: ${error.message}`);
      console.warn(`[MongoDB Warning] Please verify your MongoDB Atlas URI or local MongoDB service in backend/.env`);
      console.warn(`[MongoDB Warning] The server will still run and provide simulator & live TronWeb features!`);
      connectionPromise = null;
      return null;
    }
  })();

  return connectionPromise;
};

const getDBStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  host: mongoose.connection.host || 'Disconnected',
  name: mongoose.connection.name || 'none'
});

module.exports = { connectDB, getDBStatus };
