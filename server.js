// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const paymentRoutes = require('./routes/paymentRoutes');
const errorHandler = require('./middlewares/errorMiddleware');

const app = express();

// Start DB connection (logs inside connectDB.js should show status)
connectDB();

// CORS config - allow React dev server
const corsOptions = {
  origin: 'http://localhost:3000', // change to '*' for quick dev test only
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','x-razorpay-signature'],
  credentials: true
};

// Use CORS BEFORE any body parsing or raw-body middleware
app.use(cors(corsOptions));

// Explicit preflight responder (safe and compatible)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', corsOptions.origin);
  res.header('Access-Control-Allow-Methods', corsOptions.methods.join(','));
  res.header('Access-Control-Allow-Headers', corsOptions.allowedHeaders.join(','));
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Small health route for quick checks
app.get('/__health', (req, res) => {
  res.json({ ok: true, pid: process.pid, time: new Date().toISOString() });
});

// Raw-body middleware only for Razorpay webhook route
app.use((req, res, next) => {
  if (req.originalUrl === '/api/payments/webhook') {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      req.rawBody = data;
      try { req.body = JSON.parse(data); } catch (e) { req.body = {}; }
      next();
    });
  } else {
    next();
  }
});

// JSON parser for normal routes
app.use(express.json());

// Routes
app.use('/api/payments', paymentRoutes);

// Error handler (last)
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
