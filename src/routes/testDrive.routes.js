const router = require('express').Router();
const c = require('../controllers/testDrive.controller');
const { protect, restrictTo } = require('../middlewares/auth.middleware');

router.use(protect);

router.post('/', c.createTestDrive);
router.get('/my', c.getMyTestDrives); // must be BEFORE any '/:id' route
router.get('/', restrictTo('admin'), c.getAllTestDrives);
router.patch('/:id/status', restrictTo('admin'), c.updateStatus);

module.exports = router;
