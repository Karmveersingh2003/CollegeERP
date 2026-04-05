const router = require('express').Router();
const ctrl = require('../controllers/employee.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect, authorize('admin', 'collegeadmin'));
router.get('/',      ctrl.getEmployees);
router.post('/',     ctrl.createEmployee);
router.put('/:id',   ctrl.updateEmployee);
router.delete('/:id',ctrl.deleteEmployee);

module.exports = router;
