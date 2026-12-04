const Car = require('../models/Car');
const User = require('../models/User');
const TestDrive = require('../models/TestDrive');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/admin/stats
exports.getStats = asyncHandler(async (req, res) => {
  const [availableCars, soldCars, totalUsers, pendingTestDrives] = await Promise.all([
    Car.countDocuments({ isAvailable: true }),
    Car.countDocuments({ isAvailable: false }),
    User.countDocuments(),
    TestDrive.countDocuments({ status: 'Pending' }),
  ]);

  res.json({ success: true, data: { availableCars, soldCars, totalUsers, pendingTestDrives } });
});

// GET /api/admin/users  (registered customers, password is select:false)
exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'user' }).sort('-createdAt');
  res.json({ success: true, count: users.length, data: users });
});
