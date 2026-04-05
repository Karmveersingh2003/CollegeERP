const router = require('express').Router();
const ctrl = require('../controllers/class.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/',                authorize('admin', 'collegeadmin', 'clerk'), ctrl.getClasses);
router.post('/',               authorize('admin', 'collegeadmin'), ctrl.createClass);
router.put('/:id',             authorize('admin', 'collegeadmin'), ctrl.updateClass);
router.delete('/:id',          authorize('admin', 'collegeadmin'), ctrl.deleteClass);
router.post('/:id/sections',   authorize('admin', 'collegeadmin'), ctrl.addSection);

module.exports = router;
