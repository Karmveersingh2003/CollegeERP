const Student = require('../models/Student.model');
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
    res.status(201).json({ success: true, data: student });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Admission No already exists' });
    next(err);
  }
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
