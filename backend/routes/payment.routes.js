const router = require('express').Router();
const ctrl = require('../controllers/payment.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/',                authorize('admin', 'collegeadmin', 'clerk', 'superadmin'), ctrl.getPayments);
router.get('/defaulters',         authorize('admin', 'collegeadmin', 'clerk', 'superadmin'), ctrl.getDefaulters);
router.get('/report/summary',     authorize('admin', 'collegeadmin', 'clerk', 'superadmin'), ctrl.getSummaryReport);
router.get('/report/superadmin',  authorize('superadmin'), ctrl.getSuperAdminReport);
router.get('/export/defaulters',  authorize('superadmin'), ctrl.exportDefaultersExcel);
router.get('/export/defaulters/pdf', authorize('superadmin'), ctrl.downloadDefaultersPDF);
router.get('/:id/receipt',     authorize('admin', 'collegeadmin', 'clerk'), ctrl.downloadReceipt);
router.post('/',               authorize('clerk', 'admin', 'collegeadmin'), ctrl.collectPayment);
router.put('/:id/relaxation',  authorize('clerk', 'admin', 'collegeadmin'), ctrl.applyRelaxation);

module.exports = router;
