const router = require('express').Router();
const c = require('../controllers/car.controller');
const { protect, restrictTo } = require('../middlewares/auth.middleware');

router.get('/', c.getCars);
router.get('/featured', c.getFeaturedCars); // must be BEFORE '/:id'
router.get('/:id', c.getCarById);

router.post('/', protect, restrictTo('admin'), c.createCar);
router.put('/:id', protect, restrictTo('admin'), c.updateCar);
router.delete('/:id', protect, restrictTo('admin'), c.deleteCar);
router.patch('/:id/availability', protect, restrictTo('admin'), c.setAvailability);

module.exports = router;
