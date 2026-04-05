const mongoose = require('mongoose');

const feeItemSchema = new mongoose.Schema({
  type:   { type: String, enum: ['admission', 'tuition', 'transport', 'library', 'sports', 'other'], required: true },
  amount: { type: Number, required: true },
  dueDate:{ type: Date },
});

const feeStructureSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  college:    { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  session:    { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  class:      { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  plan:       { type: String, enum: ['monthly', 'quarterly', 'yearly'], required: true },
  items:      [feeItemSchema],
  lateFeePerDay: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('FeeStructure', feeStructureSchema);
