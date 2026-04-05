const router = require('express').Router();
const ctrl = require('../controllers/fee.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/',                    authorize('admin', 'collegeadmin', 'clerk'), ctrl.getFeeStructures);
router.get('/late-fee-preview',    authorize('admin', 'collegeadmin', 'clerk'), ctrl.getLateFeePreview);
router.post('/',                   authorize('admin', 'collegeadmin'), ctrl.createFeeStructure);
router.put('/:id',                 authorize('admin', 'collegeadmin'), ctrl.updateFeeStructure);
router.delete('/:id',              authorize('admin', 'collegeadmin'), ctrl.deleteFeeStructure);

module.exports = router;
