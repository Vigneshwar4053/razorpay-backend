// controllers/verifyPaymentController.js
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Order = require('../models/Order');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// This endpoint verifies signature returned by Checkout and updates DB
exports.verifyPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Missing parameters' });
  }

  // compute signature
  const generated_signature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');

  if (generated_signature !== razorpay_signature) {
    // mark order failed (if exists)
    await Order.findOneAndUpdate(
      { razorpay_order_id },
      { status: 'failed', $set: { 'payment.razorpay_payment_id': razorpay_payment_id } },
      { new: true }
    );

    return res.status(400).json({ success: false, message: 'Invalid signature' });
  }

  // Fetch payment details from Razorpay (optional but helpful)
  const payment = await razorpay.payments.fetch(razorpay_payment_id).catch(() => null);

  const updated = await Order.findOneAndUpdate(
    { razorpay_order_id },
    {
      status: 'paid',
      payment: {
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
        method: payment?.method || 'unknown',
        status: payment?.status || 'captured',
        captured: payment?.captured ?? true,
        created_at: payment?.created_at ? new Date(payment.created_at * 1000) : new Date(),
        amount: payment?.amount || undefined,
        currency: payment?.currency || undefined,
      },
    },
    { new: true }
  );

  return res.json({ success: true, message: 'Payment verified', order: updated });
};
