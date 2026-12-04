const router = require('express').Router();
const { getStats, getUsers } = require('../controllers/admin.controller');
const { protect, restrictTo } = require('../middlewares/auth.middleware');

router.use(protect, restrictTo('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);

module.exports = router;
