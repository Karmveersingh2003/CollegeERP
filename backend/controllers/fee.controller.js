const FeeStructure = require('../models/FeeStructure.model');
const { calcLateFee } = require('../utils/latefee.util');

exports.getFeeStructures = async (req, res, next) => {
  try {
    const filter = {};
    const college = req.user.college || req.query.college;
    if (college) filter.college = college;
    if (req.query.session) filter.session = req.query.session;
    const fees = await FeeStructure.find(filter).populate('class', 'name');
    res.json({ success: true, data: fees });
  } catch (err) { next(err); }
};

// GET /api/fees/late-fee-preview?student=&feeType=&session=
// Returns auto-calculated late fee for a student's fee type based on due date
exports.getLateFeePreview = async (req, res, next) => {
  try {
    const { feeType, session } = req.query;
    if (!feeType) return res.status(400).json({ success: false, message: 'feeType required' });

    const filter = {};
    const college = req.user.college || req.query.college;
    if (college) filter.college = college;
    if (session) filter.session = session;

    // find fee structure that has this feeType item
    const structures = await FeeStructure.find(filter);
    let daysOverdue = 0;
    let lateFee     = 0;
    let dueDate     = null;
    let lateFeePerDay = 0;

    for (const fs of structures) {
      const item = fs.items.find(i => i.type === feeType);
      if (item?.dueDate) {
        const result = calcLateFee(item.dueDate, fs.lateFeePerDay);
        if (result.daysOverdue > 0) {
          daysOverdue   = result.daysOverdue;
          lateFee       = result.lateFee;
          dueDate       = item.dueDate;
          lateFeePerDay = fs.lateFeePerDay;
        }
        break;
      }
    }

    res.json({
      success: true,
      data: { daysOverdue, lateFee, dueDate, lateFeePerDay },
    });
  } catch (err) { next(err); }
};

exports.createFeeStructure = async (req, res, next) => {
  try {
    const fee = await FeeStructure.create(req.body);
    res.status(201).json({ success: true, data: fee });
  } catch (err) { next(err); }
};

exports.updateFeeStructure = async (req, res, next) => {
  try {
    const fee = await FeeStructure.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: fee });
  } catch (err) { next(err); }
};

exports.deleteFeeStructure = async (req, res, next) => {
  try {
    await FeeStructure.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Fee structure deleted' });
  } catch (err) { next(err); }
};
