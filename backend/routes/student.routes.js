const router = require('express').Router();
const ctrl = require('../controllers/student.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

router.use(protect);
router.get('/',          authorize('admin', 'collegeadmin', 'clerk', 'superadmin'), ctrl.getStudents);
router.get('/export',    authorize('admin', 'collegeadmin', 'superadmin'), ctrl.exportStudents);
router.get('/:id',       authorize('admin', 'collegeadmin', 'clerk'), ctrl.getStudent);
router.post('/',         authorize('admin', 'collegeadmin'), ctrl.createStudent);
router.post('/import',   authorize('admin', 'collegeadmin'), upload.single('file'), ctrl.importStudents);
router.post('/:id/apply-fees', authorize('admin', 'collegeadmin'), ctrl.applyFeesToStudent);
router.put('/:id',       authorize('admin', 'collegeadmin'), ctrl.updateStudent);
router.delete('/:id',    authorize('admin', 'collegeadmin'), ctrl.deleteStudent);

module.exports = router;
