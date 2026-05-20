async function sendRideCompletedNotification(driver, ride) {
  const payload = {
    title: 'Ride completed',
    body: `Ride ${ride._id} has completed. Fare: $${ride.fare.toFixed(2)}`,
    data: {
      rideId: ride._id.toString(),
      driverId: driver._id.toString(),
    },
  };

  console.log('FCM mock send:', payload);
  return Promise.resolve({ success: true, payload });
}

module.exports = { sendRideCompletedNotification };
