// config/db.js
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI not set in .env');
    process.exit(1);
  }

  // new driver uses these as defaults; don't pass deprecated options
  const options = {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  };

  const maxRetries = 5;
  let attempts = 0;

  while (attempts < maxRetries) {
    try {
      attempts += 1;
      await mongoose.connect(uri, options);
      console.log('MongoDB Connected:', mongoose.connection.host);
      mongoose.connection.on('error', (err) => {
        console.error('MongoDB connection error:', err);
      });
      mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected');
      });
      return;
    } catch (err) {
      console.error(`MongoDB connect attempt ${attempts} failed:`, err.message || err);
      if (attempts >= maxRetries) {
        console.error('Max MongoDB connect attempts reached. Exiting.');
        process.exit(1);
      }
      await new Promise(r => setTimeout(r, 3000));
    }
  }
};

module.exports = connectDB;
