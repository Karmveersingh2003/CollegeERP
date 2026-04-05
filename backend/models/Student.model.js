const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name:           { type: String, required: true, trim: true },
  rollNumber:     { type: String },
  admissionNo:    { type: String, sparse: true },
  dob:            { type: Date },
  gender:         { type: String, enum: ['male', 'female', 'other'] },
  medium:         { type: String, enum: ['hindi', 'english'], default: 'english' },
  phone:          { type: String },
  parentName:     { type: String },
  parentPhone:    { type: String },
  address:        { type: String },
  college:        { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  session:        { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  class:          { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  section:        { type: String },
  transport:      { type: mongoose.Schema.Types.ObjectId, ref: 'TransportAllocation' },
  hasBacklog:     { type: Boolean, default: false },
  backlogSubjects:{ type: [String], default: [] },
  isActive:       { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
