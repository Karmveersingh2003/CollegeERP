const User = require('../models/User.model');
const { sendToken } = require('../utils/token.util');

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    sendToken(res, user);
  } catch (err) { next(err); }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

exports.getUsers = async (req, res, next) => {
  try {
    const filter = { role: { $ne: 'superadmin' } }; // superadmin can't be listed/edited
    const users  = await User.find(filter).populate('college', 'name').select('-password');
    res.json({ success: true, data: users });
  } catch (err) { next(err); }
};

exports.createUser = async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (!body.college) delete body.college;
    const user = await User.create(body);
    res.status(201).json({ success: true, data: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Email already exists' });
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (!body.password) delete body.password; // don't update password if blank
    if (!body.college)  delete body.college;
    // if password provided, hash it via pre-save hook
    if (req.body.password) {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      Object.assign(user, body);
      await user.save();
      return res.json({ success: true, data: user });
    }
    const user = await User.findByIdAndUpdate(req.params.id, body, { new: true }).populate('college', 'name');
    res.json({ success: true, data: user });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Email already exists' });
    next(err);
  }
};

exports.updatePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(req.body.currentPassword)))
      return res.status(400).json({ success: false, message: 'Wrong current password' });
    user.password = req.body.newPassword;
    await user.save();
    sendToken(res, user);
  } catch (err) { next(err); }
};
