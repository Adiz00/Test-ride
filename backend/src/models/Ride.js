const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    pickup: { type: String, required: true, trim: true },
    dropoff: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'in-progress', 'completed', 'cancelled'],
      default: 'requested',
      index: true,
    },
    fare: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Index for efficient lookups of active rides by driver and status.
rideSchema.index({ driver: 1, status: 1 });
rideSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Ride', rideSchema);
