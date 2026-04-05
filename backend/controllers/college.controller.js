const College = require('../models/College.model');
const Student = require('../models/Student.model');
const Payment = require('../models/Payment.model');
const User    = require('../models/User.model');

exports.getColleges = async (req, res, next) => {
  try {
    const colleges = await College.find();
    res.json({ success: true, data: colleges });
  } catch (err) { next(err); }
};

// GET /api/colleges/report — full stats per college for superadmin
exports.getCollegesReport = async (req, res, next) => {
  try {
    const colleges = await College.find().lean();

    const report = await Promise.all(colleges.map(async (col) => {
      const [totalStudents, defaulterCount, collected, pending] = await Promise.all([
        Student.countDocuments({ college: col._id, isActive: true }),
        Payment.countDocuments({ college: col._id, status: { $in: ['pending', 'partial'] } }),
        Payment.aggregate([
          { $match: { college: col._id, status: 'paid' } },
          { $group: { _id: null, total: { $sum: '$amountPaid' } } },
        ]),
        Payment.aggregate([
          { $match: { college: col._id, status: { $in: ['pending', 'partial'] } } },
          { $group: { _id: null, total: { $sum: '$balance' } } },
        ]),
      ]);

      return {
        _id:           col._id,
        name:          col.name,
        code:          col.code,
        principal:     col.principal || '-',
        phone:         col.phone    || '-',
        email:         col.email    || '-',
        isActive:      col.isActive,
        totalStudents,
        defaulterCount,
        totalCollected: collected[0]?.total || 0,
        totalPending:   pending[0]?.total   || 0,
      };
    }));

    res.json({ success: true, data: report });
  } catch (err) { next(err); }
};

exports.createCollege = async (req, res, next) => {
  try {
    const college = await College.create(req.body);
    if (req.body.adminEmail && req.body.adminPassword) {
      await User.create({
        name:     req.body.adminName || college.name + ' Admin',
        email:    req.body.adminEmail,
        password: req.body.adminPassword,
        role:     'collegeadmin',
        college:  college._id,
      });
    }
    res.status(201).json({ success: true, data: college });
  } catch (err) { next(err); }
};

exports.updateCollege = async (req, res, next) => {
  try {
    const college = await College.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!college) return res.status(404).json({ success: false, message: 'College not found' });
    res.json({ success: true, data: college });
  } catch (err) { next(err); }
};

exports.deleteCollege = async (req, res, next) => {
  try {
    await College.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'College deleted' });
  } catch (err) { next(err); }
};
