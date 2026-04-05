const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  name:      { type: String, required: true },   // e.g. "2025-2026"
  startDate: { type: Date, required: true },
  endDate:   { type: Date, required: true },
  college:   { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  isActive:  { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
