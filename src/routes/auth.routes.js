const router = require('express').Router();
const { signup, login, logout, getProfile, updateProfile } = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth.middleware');

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', logout);
router.route('/profile').get(protect, getProfile).put(protect, updateProfile);

module.exports = router;
