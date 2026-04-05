const router  = require('express').Router();
const ctrl    = require('../controllers/auth.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { body } = require('express-validator');
const validate = require('../middleware/validate.middleware');

router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
], validate, ctrl.login);

router.get('/me',       protect, ctrl.getMe);
router.put('/password', protect, ctrl.updatePassword);

// User management — admin/superadmin only
router.get('/users',       protect, authorize('superadmin', 'admin'), ctrl.getUsers);
router.post('/users',      protect, authorize('superadmin', 'admin'), [
  body('name').notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['admin', 'clerk', 'collegeadmin']),
], validate, ctrl.createUser);
router.put('/users/:id',   protect, authorize('superadmin', 'admin'), ctrl.updateUser);

module.exports = router;
