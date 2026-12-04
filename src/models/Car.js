const mongoose = require('mongoose');

const carSchema = new mongoose.Schema(
  {
    brand: { type: String, required: [true, 'Brand is required'], trim: true },
    model: { type: String, required: [true, 'Model is required'], trim: true },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [1950, 'Year must be 1950 or later'],
      max: [new Date().getFullYear() + 1, 'Year is too far in the future'],
    },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    mileage: { type: Number, default: 0, min: [0, 'Mileage cannot be negative'] },
    fuelType: {
      type: String,
      enum: { values: ['Petrol', 'Diesel', 'Hybrid', 'Electric'], message: 'fuelType must be Petrol, Diesel, Hybrid or Electric' },
      required: [true, 'Fuel type is required'],
    },
    transmission: {
      type: String,
      enum: { values: ['Automatic', 'Manual'], message: 'transmission must be Automatic or Manual' },
      required: [true, 'Transmission is required'],
    },
    condition: {
      type: String,
      enum: { values: ['New', 'Used'], message: 'condition must be New or Used' },
      required: [true, 'Condition is required'],
    },
    color: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    images: { type: [String], default: [] },
    description: { type: String, trim: true, maxlength: 2000 },
    specifications: {
      engine: { type: String, trim: true },
      horsepower: { type: Number, min: 0 },
      seats: { type: Number, min: 1 },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

carSchema.index({ brand: 1, model: 1 });
carSchema.index({ price: 1 });

module.exports = mongoose.model('Car', carSchema);
