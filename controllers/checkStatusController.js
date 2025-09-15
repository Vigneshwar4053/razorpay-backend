// controllers/checkStatusController.js
const Razorpay = require('razorpay');
const Order = require('../models/Order');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * GET /api/payments/status/:orderId
 * or GET /api/payments/status?payment_id=pay_xxx
 */
exports.checkStatus = async (req, res) => {
  const { orderId } = req.params;
  const { payment_id } = req.query;

  // Prefer local DB lookup first
  if (orderId) {
    const local = await Order.findById(orderId).lean();
    if (!local) return res.status(404).json({ success: false, message: 'Local order not found' });

    // If we have razorpay_order_id, fetch from Razorpay as well
    const rOrderId = local.razorpay_order_id;
    const razorOrder = rOrderId ? await razorpay.orders.fetch(rOrderId).catch(() => null) : null;

    return res.json({ success: true, source: 'local+razorpay', local, razorOrder });
  }

  if (payment_id) {
    // fetch payment details from Razorpay
    const payment = await razorpay.payments.fetch(payment_id).catch(() => null);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found on Razorpay' });

    // also try to find local order by razorpay_order_id
    const local = await Order.findOne({ razorpay_order_id: payment.order_id }).lean();
    return res.json({ success: true, source: 'razorpay', payment, local });
  }

  return res.status(400).json({ success: false, message: 'Provide orderId param or payment_id query' });
};
