const router = require('express').Router();
const ctrl = require('../controllers/department.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect, authorize('admin', 'collegeadmin'));
router.get('/',      ctrl.getDepartments);
router.post('/',     ctrl.createDepartment);
router.put('/:id',   ctrl.updateDepartment);
router.delete('/:id',ctrl.deleteDepartment);

module.exports = router;
