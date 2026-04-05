const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  employeeId:   { type: String, sparse: true },
  email:        { type: String },
  phone:        { type: String },
  designation:  { type: String },
  department:   { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  college:      { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  joiningDate:  { type: Date },
  salary:       { type: Number },
  isActive:     { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
