const Employee = require('../models/Employee.model');
const { paginate, paginateMeta } = require('../utils/paginate.util');
const { scopeCollege }           = require('../utils/scope.util');

exports.getEmployees = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, department, search } = req.query;
    const filter  = {};
    const college = scopeCollege(req, req.query.college);
    if (college)    filter.college    = college;
    if (department) filter.department = department;
    if (search)     filter.name       = { $regex: search, $options: 'i' };

    const total     = await Employee.countDocuments(filter);
    const employees = await paginate(
      Employee.find(filter).populate('department', 'name type'),
      page, limit
    );
    res.json({ success: true, data: employees, meta: paginateMeta(total, page, limit) });
  } catch (err) { next(err); }
};

exports.createEmployee = async (req, res, next) => {
  try {
    const college = scopeCollege(req, req.body.college);
    const body    = { ...req.body, college };
    if (!body.employeeId) delete body.employeeId;
    if (!body.college)    delete body.college;
    const emp = await Employee.create(body);
    res.status(201).json({ success: true, data: emp });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Employee ID already exists' });
    next(err);
  }
};

exports.updateEmployee = async (req, res, next) => {
  try {
    const emp = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: emp });
  } catch (err) { next(err); }
};

exports.deleteEmployee = async (req, res, next) => {
  try {
    await Employee.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Employee deleted' });
  } catch (err) { next(err); }
};
