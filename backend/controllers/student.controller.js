const Student      = require('../models/Student.model');
const FeeStructure = require('../models/FeeStructure.model');
const Payment      = require('../models/Payment.model');
const xlsx    = require('xlsx');
const { paginate, paginateMeta } = require('../utils/paginate.util');
const { scopeCollege }           = require('../utils/scope.util');

exports.getStudents = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, class: cls, section, session } = req.query;
    const filter = {};
    const college = scopeCollege(req, req.query.college);
    if (college)  filter.college = college;
    if (cls)      filter.class   = cls;
    if (section)  filter.section = section;
    if (session)  filter.session = session;
    if (search)   filter.name    = { $regex: search, $options: 'i' };

    const total    = await Student.countDocuments(filter);
    const students = await paginate(
      Student.find(filter).populate('class', 'name').populate('session', 'name'),
      page, limit
    );
    res.json({ success: true, data: students, meta: paginateMeta(total, page, limit) });
  } catch (err) { next(err); }
};

exports.getStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('class session college');
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    // collegeadmin/clerk can only view their own college's students
    const college = scopeCollege(req, null);
    if (college && student.college?._id?.toString() !== college.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, data: student });
  } catch (err) { next(err); }
};

exports.createStudent = async (req, res, next) => {
  try {
    // force college for collegeadmin/clerk — ignore whatever frontend sends
    const college = scopeCollege(req, req.body.college);
    if (!college) return res.status(400).json({ success: false, message: 'College is required' });

    const { name, session, class: cls } = req.body;
    if (!name)    return res.status(400).json({ success: false, message: 'Student name is required' });
    if (!session) return res.status(400).json({ success: false, message: 'Session is required' });
    if (!cls)     return res.status(400).json({ success: false, message: 'Class is required' });

    const body = { ...req.body, college };
    if (!body.admissionNo) delete body.admissionNo;
    const student = await Student.create(body);

    // ── Auto-create pending payment records from matching fee structure ──
    const feeFilter = { college, session };
    if (cls) feeFilter.$or = [{ class: cls }, { class: null }, { class: { $exists: false } }];
    const feeStructures = await FeeStructure.find(feeFilter);
    // pick the most specific one (class-specific over general)
    const feeStruct = feeStructures.find(f => f.class?.toString() === cls?.toString())
                   || feeStructures.find(f => !f.class);
    if (feeStruct) {
      const payments = feeStruct.items.map((item, idx) => ({
        student:     student._id,
        college,
        session,
        feeType:     item.type,
        amountDue:   item.amount,
        amountPaid:  0,
        balance:     item.amount,
        status:      'pending',
        receiptNo:   `AUTO-${student._id}-${item.type}-${idx}`,
        collectedBy: req.user._id,
      }));
      if (payments.length) await Payment.insertMany(payments, { ordered: false });
    }

    res.status(201).json({ success: true, data: student });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Admission No already exists' });
    next(err);
  }
};

exports.applyFeesToStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const college = student.college.toString();
    const session = student.session.toString();
    const cls     = student.class?.toString();

    const feeFilter = { college, session };
    if (cls) feeFilter.$or = [{ class: cls }, { class: null }, { class: { $exists: false } }];
    const feeStructures = await FeeStructure.find(feeFilter);
    const feeStruct = feeStructures.find(f => f.class?.toString() === cls)
                   || feeStructures.find(f => !f.class);

    if (!feeStruct) return res.status(404).json({ success: false, message: 'No fee structure found for this student\'s class/session' });

    let created = 0;
    for (let idx = 0; idx < feeStruct.items.length; idx++) {
      const item = feeStruct.items[idx];
      // skip if a pending/partial payment already exists for this feeType
      const exists = await Payment.findOne({
        student: student._id, session, feeType: item.type,
        status: { $in: ['pending', 'partial', 'paid'] },
      });
      if (exists) continue;
      await Payment.create({
        student:     student._id,
        college,
        session,
        feeType:     item.type,
        amountDue:   item.amount,
        amountPaid:  0,
        balance:     item.amount,
        status:      'pending',
        receiptNo:   `AUTO-${student._id}-${item.type}-${idx}`,
        collectedBy: req.user._id,
      });
      created++;
    }
    res.json({ success: true, message: `${created} fee record(s) created`, feeStructure: feeStruct.name });
  } catch (err) { next(err); }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const college = scopeCollege(req, null);
    const filter  = { _id: req.params.id };
    if (college) filter.college = college; // collegeadmin can only update their own students
    const body = { ...req.body };
    delete body.college; // never allow college change via update
    if (!body.admissionNo) delete body.admissionNo;
    const student = await Student.findOneAndUpdate(filter, body, { new: true });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found or access denied' });
    res.json({ success: true, data: student });
  } catch (err) { next(err); }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const college = scopeCollege(req, null);
    const filter  = { _id: req.params.id };
    if (college) filter.college = college;
    const student = await Student.findOneAndDelete(filter);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found or access denied' });
    res.json({ success: true, message: 'Student deleted' });
  } catch (err) { next(err); }
};

exports.importStudents = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const college = scopeCollege(req, req.body.college);
    if (!college) return res.status(400).json({ success: false, message: 'College is required' });

    const wb   = xlsx.read(req.file.buffer, { type: 'buffer' });
    const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    const docs = rows.map(r => {
      const doc = { ...r, college, session: req.body.session };
      if (!doc.admissionNo) delete doc.admissionNo;
      return doc;
    });
    const inserted = await Student.insertMany(docs, { ordered: false });
    res.json({ success: true, inserted: inserted.length });
  } catch (err) { next(err); }
};

exports.exportStudents = async (req, res, next) => {
  try {
    const filter  = {};
    const college = scopeCollege(req, req.query.college);
    if (college) filter.college = college;
    if (req.query.session) filter.session = req.query.session;

    const students = await Student.find(filter).populate('class', 'name').lean();
    const ws = xlsx.utils.json_to_sheet(students.map(s => ({
      Name:        s.name,
      AdmissionNo: s.admissionNo || '',
      Class:       s.class?.name || '',
      Section:     s.section     || '',
      Medium:      s.medium      || '',
      Phone:       s.phone       || '',
      ParentName:  s.parentName  || '',
      ParentPhone: s.parentPhone || '',
    })));
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Students');
    const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename=students.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) { next(err); }
};
