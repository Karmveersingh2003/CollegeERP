const Payment      = require('../models/Payment.model');
const Student      = require('../models/Student.model');
const College      = require('../models/College.model');
const FeeStructure = require('../models/FeeStructure.model');
const PDFDocument  = require('pdfkit');
const xlsx         = require('xlsx');
const { paginate, paginateMeta } = require('../utils/paginate.util');
const { calcLateFee } = require('../utils/latefee.util');

const generateReceiptNo = () => 'RCP' + Date.now();

const calcStatus = (balance, amountPaid) => {
  if (balance <= 0)   return 'paid';
  if (amountPaid > 0) return 'partial';
  return 'pending';
};

exports.getPayments = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, student, status, session, dateFrom, dateTo } = req.query;
    const filter = {};
    const college = req.user.college || req.query.college;
    if (college)  filter.college = college;
    if (student)  filter.student = student;
    if (status)   filter.status  = status;
    if (session)  filter.session = session;
    if (dateFrom || dateTo) {
      filter.paymentDate = {};
      if (dateFrom) filter.paymentDate.$gte = new Date(dateFrom);
      if (dateTo)   filter.paymentDate.$lte = new Date(dateTo + 'T23:59:59');
    }

    const total    = await Payment.countDocuments(filter);
    const payments = await paginate(
      Payment.find(filter)
        .populate('student', 'name admissionNo')
        .populate('collectedBy', 'name'),
      page, limit
    );
    res.json({ success: true, data: payments, meta: paginateMeta(total, page, limit) });
  } catch (err) { next(err); }
};

exports.collectPayment = async (req, res, next) => {
  try {
    const { student, feeType, session } = req.body;
    const amountPaid    = Number(req.body.amountPaid)  || 0;
    const manualLateFee = Number(req.body.lateFee)     || 0;

    let college = req.body.college || req.user.college;
    if (!college && student) {
      const stu = await Student.findById(student).select('college');
      college   = stu?.college;
    }

    // auto-calculate late fee from fee structure
    let autoLateFee = 0, daysOverdue = 0;
    const fsFilter = {};
    if (college) fsFilter.college = college;
    if (session) fsFilter.session = session;
    const structures = await FeeStructure.find(fsFilter);
    for (const fs of structures) {
      const item = fs.items.find(i => i.type === feeType);
      if (item?.dueDate && fs.lateFeePerDay > 0) {
        const result = calcLateFee(item.dueDate, fs.lateFeePerDay);
        autoLateFee  = result.lateFee;
        daysOverdue  = result.daysOverdue;
        break;
      }
    }
    const lateFee = Math.max(autoLateFee, manualLateFee);

    const existing = await Payment.findOne({
      student, feeType,
      status: { $in: ['pending', 'partial'] },
      ...(session ? { session } : {}),
    });

    if (existing) {
      existing.amountPaid += amountPaid;
      existing.lateFee     = lateFee;
      existing.balance     = Math.max(0, existing.amountDue - existing.amountPaid - existing.discount + existing.lateFee);
      existing.status      = calcStatus(existing.balance, existing.amountPaid);
      existing.collectedBy = req.user._id;
      existing.paymentDate = new Date();
      await existing.save();
      return res.json({ success: true, data: existing, updated: true, daysOverdue, autoLateFee });
    }

    const amountDue = Number(req.body.amountDue) || 0;
    const balance   = Math.max(0, amountDue - amountPaid + lateFee);
    const status    = calcStatus(balance, amountPaid);

    const payment = await Payment.create({
      student, feeType, session, college,
      amountDue, amountPaid, lateFee,
      discount: 0, discountReason: '',
      balance, status,
      receiptNo:   generateReceiptNo(),
      collectedBy: req.user._id,
    });
    res.status(201).json({ success: true, data: payment, daysOverdue, autoLateFee });
  } catch (err) { next(err); }
};

exports.applyRelaxation = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const addDiscount  = Number(req.body.discount)     || 0;
    const lateFeeRelax = Number(req.body.lateFeeRelax) || 0;

    payment.discount      += addDiscount;
    payment.discountReason = req.body.reason;
    if (lateFeeRelax > 0)
      payment.lateFee = Math.max(0, (payment.lateFee || 0) - lateFeeRelax);

    payment.balance = Math.max(0,
      payment.amountDue - payment.amountPaid - payment.discount + (payment.lateFee || 0)
    );
    payment.status = calcStatus(payment.balance, payment.amountPaid);
    await payment.save();
    res.json({ success: true, data: payment });
  } catch (err) { next(err); }
};

exports.getDefaulters = async (req, res, next) => {
  try {
    const filter = { status: { $in: ['pending', 'partial'] } };
    const college = req.user.college || req.query.college;
    if (college) filter.college = college;
    const defaulters = await Payment.find(filter)
      .populate('student', 'name admissionNo class section')
      .populate('college', 'name');
    res.json({ success: true, data: defaulters });
  } catch (err) { next(err); }
};

exports.downloadReceipt = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('student', 'name admissionNo')
      .populate('college', 'name')
      .populate('collectedBy', 'name');
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${payment.receiptNo}.pdf`);
    doc.pipe(res);
    doc.fontSize(20).text('FEE RECEIPT', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12)
      .text(`Receipt No  : ${payment.receiptNo}`)
      .text(`Date        : ${new Date(payment.paymentDate).toLocaleDateString()}`)
      .text(`College     : ${payment.college?.name || '-'}`)
      .text(`Student     : ${payment.student?.name}`)
      .text(`Adm. No     : ${payment.student?.admissionNo || '-'}`)
      .text(`Fee Type    : ${payment.feeType}`)
      .text(`Amount Due  : Rs.${payment.amountDue}`)
      .text(`Discount    : Rs.${payment.discount}`)
      .text(`Late Fee    : Rs.${payment.lateFee}`)
      .text(`Amount Paid : Rs.${payment.amountPaid}`)
      .text(`Balance     : Rs.${payment.balance}`)
      .text(`Status      : ${payment.status.toUpperCase()}`)
      .text(`Collected By: ${payment.collectedBy?.name || '-'}`);
    doc.end();
  } catch (err) { next(err); }
};

exports.getSummaryReport = async (req, res, next) => {
  try {
    const matchBase = {};
    const college = req.user.college || req.query.college;
    if (college) matchBase.college = new (require('mongoose').Types.ObjectId)(college.toString());
    if (req.query.session) matchBase.session = new (require('mongoose').Types.ObjectId)(req.query.session.toString());

    const [totalCollected, totalPending, transportFees] = await Promise.all([
      Payment.aggregate([{ $match: { ...matchBase, status: 'paid' } },                          { $group: { _id: null, total: { $sum: '$amountPaid' } } }]),
      Payment.aggregate([{ $match: { ...matchBase, status: { $in: ['pending', 'partial'] } } }, { $group: { _id: null, total: { $sum: '$balance'    } } }]),
      Payment.aggregate([{ $match: { ...matchBase, feeType: 'transport' } },                    { $group: { _id: null, total: { $sum: '$amountDue'  } } }]),
    ]);

    res.json({
      success: true,
      data: {
        totalCollected: totalCollected[0]?.total || 0,
        totalPending:   totalPending[0]?.total   || 0,
        transportFees:  transportFees[0]?.total  || 0,
      },
    });
  } catch (err) { next(err); }
};

// ── SuperAdmin: full cross-college defaulter report ──
exports.getSuperAdminReport = async (req, res, next) => {
  try {
    const colleges = await College.find().lean();
    const report   = await Promise.all(colleges.map(async (col) => {
      const [students, defaulters, collected, pending] = await Promise.all([
        Student.countDocuments({ college: col._id, isActive: true }),
        Payment.countDocuments({ college: col._id, status: { $in: ['pending', 'partial'] } }),
        Payment.aggregate([{ $match: { college: col._id, status: 'paid' } },                          { $group: { _id: null, t: { $sum: '$amountPaid' } } }]),
        Payment.aggregate([{ $match: { college: col._id, status: { $in: ['pending', 'partial'] } } }, { $group: { _id: null, t: { $sum: '$balance'    } } }]),
      ]);
      return {
        college:        col.name,
        code:           col.code,
        totalStudents:  students,
        defaulterCount: defaulters,
        totalCollected: collected[0]?.t || 0,
        totalPending:   pending[0]?.t   || 0,
      };
    }));
    res.json({ success: true, data: report });
  } catch (err) { next(err); }
};

// ── SuperAdmin: export all defaulters as Excel ──
exports.exportDefaultersExcel = async (req, res, next) => {
  try {
    const filter = { status: { $in: ['pending', 'partial'] } };
    if (req.query.college) filter.college = req.query.college;

    const defaulters = await Payment.find(filter)
      .populate('student', 'name admissionNo')
      .populate('college', 'name')
      .lean();

    const rows = defaulters.map(d => ({
      College:      d.college?.name    || '-',
      Student:      d.student?.name    || '-',
      AdmissionNo:  d.student?.admissionNo || '-',
      FeeType:      d.feeType,
      AmountDue:    d.amountDue,
      AmountPaid:   d.amountPaid,
      LateFee:      d.lateFee || 0,
      Discount:     d.discount || 0,
      Balance:      d.balance,
      Status:       d.status,
    }));

    const ws = xlsx.utils.json_to_sheet(rows);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Defaulters');
    const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=defaulters.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) { next(err); }
};

// ── SuperAdmin: download full defaulter PDF report ──
exports.downloadDefaultersPDF = async (req, res, next) => {
  try {
    const filter = { status: { $in: ['pending', 'partial'] } };
    if (req.query.college) filter.college = req.query.college;

    const defaulters = await Payment.find(filter)
      .populate('student', 'name admissionNo')
      .populate('college', 'name')
      .lean();

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=defaulters-report.pdf');
    doc.pipe(res);

    doc.fontSize(18).text('FEE DEFAULTERS REPORT', { align: 'center' });
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    // group by college
    const byCollege = {};
    defaulters.forEach(d => {
      const name = d.college?.name || 'Unknown';
      if (!byCollege[name]) byCollege[name] = [];
      byCollege[name].push(d);
    });

    for (const [collegeName, records] of Object.entries(byCollege)) {
      doc.fontSize(13).fillColor('#1e293b').text(collegeName, { underline: true });
      doc.fontSize(9).fillColor('#64748b').text(`${records.length} defaulter(s)`);
      doc.moveDown(0.3);

      records.forEach((d, i) => {
        doc.fontSize(10).fillColor('#374151')
          .text(`${i + 1}. ${d.student?.name || '-'} (${d.student?.admissionNo || 'No ID'}) — ${d.feeType} — Due: Rs.${d.amountDue} — Paid: Rs.${d.amountPaid} — Balance: Rs.${d.balance} — ${d.status.toUpperCase()}`);
      });
      doc.moveDown();
    }

    doc.end();
  } catch (err) { next(err); }
};
