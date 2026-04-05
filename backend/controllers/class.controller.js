const Class = require('../models/Class.model');
const { scopeCollege } = require('../utils/scope.util');

exports.getClasses = async (req, res, next) => {
  try {
    const filter  = {};
    const college = scopeCollege(req, req.query.college);
    if (college) filter.college = college;
    if (req.query.session) filter.session = req.query.session;
    const classes = await Class.find(filter).populate('session', 'name').sort('order');
    res.json({ success: true, data: classes });
  } catch (err) { next(err); }
};

exports.createClass = async (req, res, next) => {
  try {
    const college = scopeCollege(req, req.body.college);
    const cls = await Class.create({ ...req.body, college });
    res.status(201).json({ success: true, data: cls });
  } catch (err) { next(err); }
};

exports.addSection = async (req, res, next) => {
  try {
    const cls = await Class.findByIdAndUpdate(
      req.params.id,
      { $push: { sections: { name: req.body.name } } },
      { new: true }
    );
    res.json({ success: true, data: cls });
  } catch (err) { next(err); }
};

exports.updateClass = async (req, res, next) => {
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: cls });
  } catch (err) { next(err); }
};

exports.deleteClass = async (req, res, next) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Class deleted' });
  } catch (err) { next(err); }
};
