const { Route, Bus, TransportAllocation } = require('../models/Transport.model');
const Payment = require('../models/Payment.model');
const Student = require('../models/Student.model');

exports.getRoutes = async (req, res, next) => {
  try {
    const college = req.user.college || req.query.college;
    const filter  = college ? { college } : {};
    const routes  = await Route.find(filter);
    res.json({ success: true, data: routes });
  } catch (err) { next(err); }
};

exports.createRoute = async (req, res, next) => {
  try {
    const college = req.user.college || req.body.college || undefined;
    const route   = await Route.create({ ...req.body, college });
    res.status(201).json({ success: true, data: route });
  } catch (err) { next(err); }
};

exports.getBuses = async (req, res, next) => {
  try {
    const college = req.user.college || req.query.college;
    const filter  = college ? { college } : {};
    const buses   = await Bus.find(filter).populate('route', 'name stops');
    res.json({ success: true, data: buses });
  } catch (err) { next(err); }
};

exports.createBus = async (req, res, next) => {
  try {
    const college = req.user.college || req.body.college || undefined;
    const bus     = await Bus.create({ ...req.body, college });
    res.status(201).json({ success: true, data: bus });
  } catch (err) { next(err); }
};

exports.allocateStudent = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.body.bus).populate('route');
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found' });

    // Capacity check
    const count = await TransportAllocation.countDocuments({ bus: bus._id, session: req.body.session });
    if (count >= bus.capacity)
      return res.status(400).json({ success: false, message: `Bus full (capacity: ${bus.capacity})` });

    const college = req.user.college || req.body.college || undefined;
    const alloc   = await TransportAllocation.create({ ...req.body, college });

    // ── Auto-calculate transport fee from stop fare ──
    const route    = bus.route;
    const stopName = req.body.stop;
    const stopData = route?.stops?.find(s => s.name === stopName);
    const fare     = stopData?.fare || 0;

    if (fare > 0) {
      // get college from student if admin has no college
      const student   = await Student.findById(req.body.student).select('college');
      const payCollege = college || student?.college || undefined;
      const receiptNo  = 'TRP' + Date.now();
      await Payment.create({
        student:        req.body.student,
        college:        payCollege,
        session:        req.body.session,
        feeType:        'transport',
        amountDue:      fare,
        amountPaid:     0,
        balance:        fare,
        status:         'pending',
        receiptNo,
        collectedBy:    req.user._id,
        discountReason: `Auto: ${stopName} on route ${route.name}`,
      });
    }

    res.status(201).json({
      success: true,
      data: alloc,
      transportFee: fare,
      message: fare > 0
        ? `Student allocated. Transport fee ₹${fare} created for stop "${stopName}"`
        : 'Student allocated. No fare set for this stop.',
    });
  } catch (err) { next(err); }
};

exports.getAllocations = async (req, res, next) => {
  try {
    const college = req.user.college || req.query.college;
    const filter  = college ? { college } : {};
    const allocs  = await TransportAllocation.find(filter)
      .populate('student', 'name admissionNo')
      .populate('bus', 'busNumber capacity _id')
      .populate('route', 'name stops');
    res.json({ success: true, data: allocs });
  } catch (err) { next(err); }
};

exports.removeAllocation = async (req, res, next) => {
  try {
    await TransportAllocation.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Allocation removed' });
  } catch (err) { next(err); }
};

// Get fare preview for a route's stops
exports.getRouteFares = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) return res.status(404).json({ success: false, message: 'Route not found' });
    res.json({ success: true, data: route.stops });
  } catch (err) { next(err); }
};
