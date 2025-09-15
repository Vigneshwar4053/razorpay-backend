// routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const asyncHandler = require('../middlewares/asyncHandler');

// controllers
const createOrderCtrl = require('../controllers/createOrderController');
const verifyPaymentCtrl = require('../controllers/verifyPaymentController');
const checkStatusCtrl = require('../controllers/checkStatusController');
const refundCtrl = require('../controllers/refundController');

// Create an order
router.post('/create-order', asyncHandler(createOrderCtrl.createOrder));

// Verify payment after checkout
router.post('/verify-payment', asyncHandler(verifyPaymentCtrl.verifyPayment));

// Check status (by local order id)
router.get('/status/:orderId', asyncHandler(checkStatusCtrl.checkStatus));
// or by payment_id: GET /api/payments/status?payment_id=pay_xxx
router.get('/status', asyncHandler(checkStatusCtrl.checkStatus));

// Refund (protect this route with auth in production)
router.post('/refund', asyncHandler(refundCtrl.refundPayment));

// Optional: webhook remains in your original controller or add as another controller file
// router.post('/webhook', asyncHandler(webhookController.razorpayWebhook));

module.exports = router;
