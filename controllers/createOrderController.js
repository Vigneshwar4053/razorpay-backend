// controllers/createOrderController.js
const Razorpay = require('razorpay');
const Order = require('../models/Order');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', items = [], userId, payment_capture = 1 } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const internalReceipt = `rcpt_${Date.now()}`;
    const options = { amount, currency, receipt: internalReceipt, payment_capture: payment_capture ? 1 : 0 };

    let razorOrder;
    try {
      razorOrder = await razorpay.orders.create(options);
    } catch (rpErr) {
      // Log the full error object to understand why SDK failed
      console.error('Razorpay order create failed — full error:', {
        message: rpErr?.message,
        status: rpErr?.status,
        error: rpErr?.error,
        description: rpErr?.error?.description,
        cause: rpErr?.cause,
        stack: rpErr?.stack,
      });
      // Provide clear client response
      return res.status(502).json({ success: false, message: 'Payment provider error', detail: rpErr?.message || 'Razorpay error' });
    }

    let orderDoc;
    try {
      orderDoc = await Order.create({
        user: userId || null,
        internal_receipt: internalReceipt,
        amount: razorOrder.amount,
        currency: razorOrder.currency,
        razorpay_order_id: razorOrder.id,
        status: 'created',
        items,
      });
    } catch (dbErr) {
      console.error('Failed to save order to DB:', dbErr && dbErr.message ? dbErr.message : dbErr);
      // Optionally: consider deleting razorOrder here if desired (but only if cleanup is needed)
      return res.status(503).json({ success: false, message: 'Database unavailable. Try again later.' });
    }

    return res.json({
      success: true,
      order: {
        id: razorOrder.id,
        amount: razorOrder.amount,
        currency: razorOrder.currency,
        receipt: razorOrder.receipt,
      },
      localOrderId: orderDoc._id
    });
  } catch (err) {
    console.error('createOrder unexpected error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
