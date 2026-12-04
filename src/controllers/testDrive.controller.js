const mongoose = require('mongoose');
const Car = require('../models/Car');
const TestDrive = require('../models/TestDrive');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const STATUSES = TestDrive.schema.path('status').enumValues;

// POST /api/test-drives
exports.createTestDrive = asyncHandler(async (req, res) => {
  const { carId, requestedDate, notes } = req.body;

  if (!carId || !mongoose.isValidObjectId(carId)) throw new AppError('A valid carId is required', 400);
  if (!requestedDate) throw new AppError('requestedDate is required', 400);

  const date = new Date(requestedDate);
  if (Number.isNaN(date.getTime())) throw new AppError('requestedDate is not a valid date', 400);

  const car = await Car.findById(carId);
  if (!car) throw new AppError('Car not found', 404);

  // userId always comes from the authenticated user, never from the body
  const testDrive = await TestDrive.create({ userId: req.user._id, carId, requestedDate: date, notes });
  await testDrive.populate('carId', 'brand model year price');
  res.status(201).json({ success: true, data: testDrive });
});

// GET /api/test-drives/my
exports.getMyTestDrives = asyncHandler(async (req, res) => {
  const items = await TestDrive.find({ userId: req.user._id })
    .sort('-createdAt')
    .populate('carId', 'brand model year price images');
  res.json({ success: true, count: items.length, data: items });
});

// GET /api/test-drives  (admin)
exports.getAllTestDrives = asyncHandler(async (req, res) => {
  const items = await TestDrive.find()
    .sort('-createdAt')
    .populate('userId', 'name email phone')
    .populate('carId', 'brand model year price');
  res.json({ success: true, count: items.length, data: items });
});

// PATCH /api/test-drives/:id/status  (admin)
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw new AppError(`status must be one of: ${STATUSES.join(', ')}`, 400);

  const testDrive = await TestDrive.findById(req.params.id);
  if (!testDrive) throw new AppError('Test drive request not found', 404);

  testDrive.status = status;
  await testDrive.save();
  await testDrive.populate([
    { path: 'userId', select: 'name email phone' },
    { path: 'carId', select: 'brand model year price' },
  ]);
  res.json({ success: true, data: testDrive });
});
