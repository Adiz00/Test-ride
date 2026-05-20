const Ride = require('../models/Ride');
const User = require('../models/User');
const { sendRideCompletedNotification } = require('./firebaseMock');

function estimateDistance(pickup, dropoff) {
  const base = Math.max(2, Math.abs(pickup.length - dropoff.length));
  return Math.min(30, base + Math.random() * 5);
}

async function processRideCompletion(rideId) {
  const ride = await Ride.findById(rideId).populate('driver');
  if (!ride || ride.status !== 'completed') {
    return;
  }

  const distance = estimateDistance(ride.pickup, ride.dropoff);
  const fare = Number((2.5 + distance * 1.75).toFixed(2));

  ride.fare = fare;
  await ride.save();

  if (ride.driver) {
    await User.findByIdAndUpdate(ride.driver._id, { $inc: { totalEarnings: fare } });
    await sendRideCompletedNotification(ride.driver, ride);
  }
}

function scheduleRideCompletion(rideId) {
  setTimeout(() => {
    processRideCompletion(rideId).catch((error) => {
      console.error('Ride completion job failed:', error);
    });
  }, 100);
}

module.exports = {
  scheduleRideCompletion,
};
