// controllers/refundController.js
const Razorpay = require('razorpay');
const Order = require('../models/Order');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * POST /api/payments/refund
 * Body: { razorpay_payment_id, amount } // amount optional (in paise). If omitted, full refund.
 *
 * NOTE: protect this route with auth (admin) in production.
 */
exports.refundPayment = async (req, res) => {
  const { razorpay_payment_id, amount } = req.body;

  if (!razorpay_payment_id) {
    return res.status(400).json({ success: false, message: 'razorpay_payment_id required' });
  }

  // Call Razorpay refund API (partial if amount provided)
  const refundBody = amount ? { amount } : {}; // amount in paise
  const refund = await razorpay.payments.refund(razorpay_payment_id, refundBody).catch(err => {
    console.error('Refund error', err);
    return null;
  });

  if (!refund) {
    return res.status(500).json({ success: false, message: 'Refund failed at Razorpay' });
  }

  // Update local order (mark refunded or partially_refunded)
  const local = await Order.findOneAndUpdate(
    { 'payment.razorpay_payment_id': razorpay_payment_id },
    {
      status: refund.status === 'processed' || refund.status === 'success' ? 'refunded' : 'partially_refunded',
      $set: { 'payment.refund': refund }
    },
    { new: true }
  );

  return res.json({ success: true, refund, order: local });
};
