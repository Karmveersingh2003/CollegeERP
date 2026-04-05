const Session = require('../models/Session.model');
const Student = require('../models/Student.model');
const Class   = require('../models/Class.model');
const { scopeCollege } = require('../utils/scope.util');

exports.getSessions = async (req, res, next) => {
  try {
    const filter  = {};
    const college = scopeCollege(req, req.query.college);
    if (college) filter.college = college;
    const sessions = await Session.find(filter).populate('college', 'name');
    res.json({ success: true, data: sessions });
  } catch (err) { next(err); }
};

exports.createSession = async (req, res, next) => {
  try {
    const college = scopeCollege(req, req.body.college);
    const { name, startDate, endDate } = req.body;
    if (!name || !college || !startDate || !endDate)
      return res.status(400).json({ success: false, message: 'name, college, startDate and endDate are required' });
    const session = await Session.create({ name, startDate, endDate, college });
    res.status(201).json({ success: true, data: session });
  } catch (err) { next(err); }
};

exports.activateSession = async (req, res, next) => {
  try {
    const newSession = await Session.findById(req.params.id);
    if (!newSession) return res.status(404).json({ success: false, message: 'Session not found' });

    // collegeadmin can only activate their own college's session
    const college = scopeCollege(req, null);
    if (college && newSession.college?.toString() !== college.toString())
      return res.status(403).json({ success: false, message: 'Access denied' });

    await Session.updateMany({ college: newSession.college, isActive: true }, { isActive: false });
    newSession.isActive = true;
    await newSession.save();

    const students = await Student.find({ college: newSession.college, isActive: true }).populate('class');
    const classes  = await Class.find({ college: newSession.college, session: newSession._id }).sort('order');

    for (const student of students) {
      const currentOrder = student.class?.order ?? 0;
      const nextClass    = classes.find(c => c.order === currentOrder + 1);
      if (nextClass) {
        student.session = newSession._id;
        student.class   = nextClass._id;
        await student.save();
      }
    }
    res.json({ success: true, message: 'Session activated and students promoted', data: newSession });
  } catch (err) { next(err); }
};
