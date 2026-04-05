const router = require('express').Router();
const ctrl = require('../controllers/session.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', authorize('superadmin', 'admin', 'collegeadmin', 'clerk'), ctrl.getSessions);
router.post('/',             authorize('admin', 'collegeadmin'), ctrl.createSession);
router.put('/:id/activate',  authorize('admin', 'collegeadmin'), ctrl.activateSession);

module.exports = router;
