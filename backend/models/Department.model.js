const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name:    { type: String, required: true },
  type:    { type: String, enum: ['teaching', 'non-teaching'], required: true },
  college: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
