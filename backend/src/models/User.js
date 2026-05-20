const mongoose = require('mongoose');

const vehicleInfoSchema = new mongoose.Schema(
  {
    plate: { type: String, trim: true, required: true },
    model: { type: String, trim: true, required: true },
    capacity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    email: { type: String, trim: true, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['passenger', 'driver', 'admin'], default: 'passenger' },
    vehicleInfo: { type: vehicleInfoSchema, required: function () { return this.role === 'driver'; } },
    totalEarnings: { type: Number, default: 0 },
    refreshToken: { type: String },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
