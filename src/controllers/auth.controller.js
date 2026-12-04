const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const pick = require('../utils/pick');

const signToken = (id) =>
  jwt.sign(
    { id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const sanitizeUser = (user) => {
  const obj = user.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

// POST /api/auth/signup
exports.signup = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: 'user'
  });

  res.status(201).json({
    success: true,
    token: signToken(user._id),
    user: sanitizeUser(user)
  });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email ||
    !password
  ) {
    throw new AppError('Please provide email and password', 400);
  }

  const user = await User.findOne({
    email: email.toLowerCase().trim()
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  res.json({
    success: true,
    token: signToken(user._id),
    user: sanitizeUser(user)
  });
});

// POST /api/auth/logout
exports.logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully. Please discard your token.'
  });
});

// GET /api/auth/profile
exports.getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user)
  });
});

// PUT /api/auth/profile
exports.updateProfile = asyncHandler(async (req, res) => {
  const updates = pick(req.body, ['name', 'phone', 'avatar']);

  if (Object.keys(updates).length === 0) {
    throw new AppError('Provide at least one of: name, phone, avatar', 400);
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    user: sanitizeUser(user)
  });
});