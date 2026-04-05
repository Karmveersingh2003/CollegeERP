const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  student:      { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  college:      { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  session:      { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
  feeStructure: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeStructure' },
  feeType:      { type: String, enum: ['admission', 'tuition', 'transport', 'library', 'sports', 'other'] },
  amountDue:    { type: Number, required: true },
  amountPaid:   { type: Number, required: true },
  lateFee:      { type: Number, default: 0 },
  discount:     { type: Number, default: 0 },
  discountReason:{ type: String },
  balance:      { type: Number, default: 0 },
  paymentDate:  { type: Date, default: Date.now },
  receiptNo:    { type: String, unique: true },
  collectedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status:       { type: String, enum: ['paid', 'partial', 'pending'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
