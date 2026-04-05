const router = require('express').Router();
const ctrl = require('../controllers/transport.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/routes',             authorize('admin', 'collegeadmin'), ctrl.getRoutes);
router.post('/routes',            authorize('admin', 'collegeadmin'), ctrl.createRoute);
router.get('/routes/:id/fares',   authorize('admin', 'collegeadmin', 'clerk'), ctrl.getRouteFares);
router.get('/buses',              authorize('admin', 'collegeadmin'), ctrl.getBuses);
router.post('/buses',             authorize('admin', 'collegeadmin'), ctrl.createBus);
router.get('/allocations',        authorize('admin', 'collegeadmin', 'clerk'), ctrl.getAllocations);
router.post('/allocations',       authorize('admin', 'collegeadmin'), ctrl.allocateStudent);
router.delete('/allocations/:id', authorize('admin', 'collegeadmin'), ctrl.removeAllocation);

module.exports = router;
