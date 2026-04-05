const mongoose = require('mongoose');

const collegeSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  code:       { type: String, required: true, unique: true, uppercase: true },
  address:    { type: String },
  phone:      { type: String },
  email:      { type: String },
  principal:  { type: String },
  isActive:   { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('College', collegeSchema);
