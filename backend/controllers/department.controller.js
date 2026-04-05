const Department = require('../models/Department.model');
const { scopeCollege } = require('../utils/scope.util');

exports.getDepartments = async (req, res, next) => {
  try {
    const filter  = {};
    const college = scopeCollege(req, req.query.college);
    if (college) filter.college = college;
    const depts = await Department.find(filter);
    res.json({ success: true, data: depts });
  } catch (err) { next(err); }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const college = scopeCollege(req, req.body.college);
    const dept = await Department.create({ ...req.body, college });
    res.status(201).json({ success: true, data: dept });
  } catch (err) { next(err); }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: dept });
  } catch (err) { next(err); }
};

exports.deleteDepartment = async (req, res, next) => {
  try {
    await Department.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Department deleted' });
  } catch (err) { next(err); }
};
