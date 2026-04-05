const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  name: { type: String, required: true }, // A, B, C
});

const classSchema = new mongoose.Schema({
  name:     { type: String, required: true }, // Class 1, Class 10, Year 1
  college:  { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  session:  { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  sections: [sectionSchema],
  order:    { type: Number, default: 0 }, // for promotion ordering
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);
