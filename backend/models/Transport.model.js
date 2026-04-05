const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  distance: { type: Number },
  fare:     { type: Number },
});

const routeSchema = new mongoose.Schema({
  name:    { type: String, required: true },
  college: { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  stops:   [stopSchema],
}, { timestamps: true });

const busSchema = new mongoose.Schema({
  busNumber:   { type: String, required: true },
  capacity:    { type: Number, required: true },
  driver:      { type: String },
  driverPhone: { type: String },
  route:       { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  college:     { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
}, { timestamps: true });

const allocationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, unique: true },
  bus:     { type: mongoose.Schema.Types.ObjectId, ref: 'Bus', required: true },
  route:   { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  stop:    { type: String },
  college: { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
}, { timestamps: true });

const Route               = mongoose.model('Route', routeSchema);
const Bus                 = mongoose.model('Bus', busSchema);
const TransportAllocation = mongoose.model('TransportAllocation', allocationSchema);

module.exports = { Route, Bus, TransportAllocation };
