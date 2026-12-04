const mongoose = require('mongoose');

const testDriveSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    carId: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    requestedDate: { type: Date, required: [true, 'requestedDate is required'] },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

testDriveSchema.index({ userId: 1, createdAt: -1 });
testDriveSchema.index({ carId: 1, requestedDate: 1 });

module.exports = mongoose.model('TestDrive', testDriveSchema);
