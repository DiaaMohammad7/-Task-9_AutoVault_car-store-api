const Car = require('../models/Car');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const pick = require('../utils/pick');

const CAR_FIELDS = [
  'brand', 'model', 'year', 'price', 'mileage', 'fuelType', 'transmission',
  'condition', 'color', 'isAvailable', 'isFeatured', 'images', 'description', 'specifications',
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

const num = (v, name) => {
  if (v === undefined || v === '') return undefined;
  const n = Number(v);
  if (typeof v !== 'string' || Number.isNaN(n)) throw new AppError(`${name} must be a number`, 400);
  return n;
};

// case-insensitive match against enum values
const oneOf = (v, allowed, name) => {
  const s = str(v);
  if (!s) return undefined;
  const found = allowed.find((a) => a.toLowerCase() === s.toLowerCase());
  if (!found) throw new AppError(`${name} must be one of: ${allowed.join(', ')}`, 400);
  return found;
};

const SORTS = {
  newest: { createdAt: -1 },
  price: { price: 1 },
  price_asc: { price: 1 },
  '-price': { price: -1 },
  price_desc: { price: -1 },
};

// GET /api/cars
exports.getCars = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = {};

  const brand = str(q.brand);
  if (brand) filter.brand = new RegExp(`^${escapeRegex(brand)}$`, 'i');

  const condition = oneOf(q.condition, Car.schema.path('condition').enumValues, 'condition');
  if (condition) filter.condition = condition;
  const transmission = oneOf(q.transmission, Car.schema.path('transmission').enumValues, 'transmission');
  if (transmission) filter.transmission = transmission;

  const minPrice = num(q.minPrice, 'minPrice');
  const maxPrice = num(q.maxPrice, 'maxPrice');
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const search = str(q.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ brand: rx }, { model: rx }];
  }

  const sort = SORTS[str(q.sort)] || SORTS.newest;
  const page = Math.max(parseInt(q.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 10, 1), 50);

  const [total, cars] = await Promise.all([
    Car.countDocuments(filter),
    Car.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
  ]);

  res.json({
    success: true,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    count: cars.length,
    data: cars,
  });
});

// GET /api/cars/featured
exports.getFeaturedCars = asyncHandler(async (req, res) => {
  const cars = await Car.find({ isFeatured: true }).sort('-createdAt');
  res.json({ success: true, count: cars.length, data: cars });
});

// GET /api/cars/:id
exports.getCarById = asyncHandler(async (req, res) => {
  const car = await Car.findById(req.params.id);
  if (!car) throw new AppError('Car not found', 404);
  res.json({ success: true, data: car });
});

// POST /api/cars  (admin)
exports.createCar = asyncHandler(async (req, res) => {
  const data = pick(req.body, CAR_FIELDS);
  const car = await Car.create({ ...data, createdBy: req.user._id });
  res.status(201).json({ success: true, data: car });
});

// PUT /api/cars/:id  (admin)
exports.updateCar = asyncHandler(async (req, res) => {
  const updates = pick(req.body, CAR_FIELDS);
  if (Object.keys(updates).length === 0) throw new AppError('No valid fields to update', 400);
  const car = await Car.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!car) throw new AppError('Car not found', 404);
  res.json({ success: true, data: car });
});

// DELETE /api/cars/:id  (admin)
exports.deleteCar = asyncHandler(async (req, res) => {
  const car = await Car.findByIdAndDelete(req.params.id);
  if (!car) throw new AppError('Car not found', 404);
  res.json({ success: true, message: 'Car deleted' });
});

// PATCH /api/cars/:id/availability  (admin)
exports.setAvailability = asyncHandler(async (req, res) => {
  const { isAvailable } = req.body;
  if (typeof isAvailable !== 'boolean') throw new AppError('isAvailable must be true or false', 400);
  const car = await Car.findByIdAndUpdate(req.params.id, { isAvailable }, { new: true, runValidators: true });
  if (!car) throw new AppError('Car not found', 404);
  res.json({ success: true, data: car });
});
