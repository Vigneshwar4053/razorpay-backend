// models/Order.js
const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  razorpay_payment_id: { type: String },
  razorpay_order_id: { type: String },
  razorpay_signature: { type: String },
  method: { type: String },
  status: { type: String },
  captured: { type: Boolean },
  created_at: { type: Date },
  amount: { type: Number }, // in paise
  currency: { type: String },
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false }, // optional
  internal_receipt: { type: String, required: true, unique: true },
  amount: { type: Number, required: true }, // in paise
  currency: { type: String, default: 'INR' },
  razorpay_order_id: { type: String }, // from Razorpay
  status: { type: String, enum: ['created','paid','failed','refunded'], default: 'created' },
  items: [{ name: String, qty: Number, price: Number }], // optional line items (price in paise or rupees — be consistent)
  payment: PaymentSchema,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

OrderSchema.pre('save', function(next){
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Order', OrderSchema);
