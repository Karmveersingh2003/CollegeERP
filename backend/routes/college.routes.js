const router = require('express').Router();
const ctrl = require('../controllers/college.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/',        authorize('superadmin', 'admin', 'collegeadmin', 'clerk'), ctrl.getColleges);
router.get('/report',  authorize('superadmin'), ctrl.getCollegesReport);
router.post('/',       authorize('superadmin', 'admin'), ctrl.createCollege);
router.put('/:id',     authorize('superadmin', 'admin'), ctrl.updateCollege);
router.delete('/:id',  authorize('superadmin'), ctrl.deleteCollege);

module.exports = router;
