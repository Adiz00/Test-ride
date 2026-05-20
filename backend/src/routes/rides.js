const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const Ride = require('../models/Ride');
const StatusLog = require('../models/StatusLog');
const User = require('../models/User');
const { requestRideSchema, acceptRideSchema, rideStatusSchema } = require('../utils/validationSchemas');
const { scheduleRideCompletion } = require('../services/rideProcessor');
const { joinRoomForUser } = require('../utils/socket');

const router = express.Router();

router.use(auth);

router.post(
  '/request',
  authorize('passenger'),
  validate(requestRideSchema),
  asyncHandler(async (req, res) => {
    const ride = await Ride.create({
      passenger: req.user.id,
      pickup: req.body.pickup,
      dropoff: req.body.dropoff,
    });

    const io = req.app.get('io');
    joinRoomForUser(req.user.id, `ride:${ride._id}`);

    io.to('drivers').emit('ride:new', {
      rideId: ride._id,
      pickup: ride.pickup,
      dropoff: ride.dropoff,
      fare: 0,
    });

    return res.status(201).json({ success: true, data: ride });
  })
);

router.patch(
  '/:id/accept',
  authorize('driver'),
  validate(acceptRideSchema),
  asyncHandler(async (req, res) => {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found', code: 'NOT_FOUND' });
    }

    if (ride.status !== 'requested') {
      return res.status(400).json({ success: false, message: 'Ride can only be accepted when requested', code: 'INVALID_RIDE_STATUS' });
    }

    const activeRide = await Ride.findOne({
      driver: req.user.id,
      status: { $in: ['requested', 'accepted', 'in-progress'] },
    });

    if (activeRide) {
      return res.status(400).json({ success: false, message: 'Driver already has an active ride', code: 'DRIVER_BUSY' });
    }

    ride.driver = req.user.id;
    ride.status = 'accepted';
    await ride.save();

    await StatusLog.create({
      rideId: ride._id,
      fromStatus: 'requested',
      toStatus: 'accepted',
      changedBy: req.user.id,
    });

    const io = req.app.get('io');
    joinRoomForUser(req.user.id, `ride:${ride._id}`);

    const driver = await User.findById(req.user.id).select('name vehicleInfo');
    io.to(`ride:${ride._id}`).emit('ride:accepted', {
      driverId: req.user.id,
      driverName: driver?.name || undefined,
      vehicle: driver?.vehicleInfo || undefined,
    });

    return res.json({ success: true, data: ride });
  })
);

router.patch(
  '/:id/status',
  authorize('driver'),
  validate(rideStatusSchema),
  asyncHandler(async (req, res) => {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      return res.status(404).json({ success: false, message: 'Ride not found', code: 'NOT_FOUND' });
    }

    const nextStatus = req.body.status;
    const allowedTransitions = {
      requested: ['accepted'],
      accepted: ['in-progress', 'cancelled'],
      'in-progress': ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };

    if (!allowedTransitions[ride.status]?.includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status transition', code: 'INVALID_TRANSITION' });
    }

    if (nextStatus === 'accepted') {
      const activeRide = await Ride.findOne({
        driver: req.user.id,
        status: { $in: ['requested', 'accepted', 'in-progress'] },
      });

      if (activeRide) {
        return res.status(400).json({ success: false, message: 'Driver already has an active ride', code: 'DRIVER_BUSY' });
      }
      ride.driver = req.user.id;
    }

    if (ride.driver && ride.driver.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Driver can only update own rides', code: 'FORBIDDEN' });
    }

    const previousStatus = ride.status;
    ride.status = nextStatus;
    await ride.save();

    await StatusLog.create({
      rideId: ride._id,
      fromStatus: previousStatus,
      toStatus: nextStatus,
      changedBy: req.user.id,
    });

    const io = req.app.get('io');
    io.to(`ride:${ride._id}`).emit('ride:statusUpdate', {
      rideId: ride._id,
      status: nextStatus,
      timestamp: new Date().toISOString(),
    });

    if (nextStatus === 'completed') {
      scheduleRideCompletion(ride._id);
    }

    return res.json({ success: true, data: ride });
  })
);

router.get(
  '/active',
  authorize('driver'),
  asyncHandler(async (req, res) => {
    const ride = await Ride.findOne({
      driver: req.user.id,
      status: { $in: ['accepted', 'in-progress'] },
    })
      .populate('passenger', 'name email')
      .exec();

    if (!ride) {
      return res.status(404).json({ success: false, message: 'No active ride found', code: 'NOT_FOUND' });
    }

    return res.json({ success: true, data: ride });
  })
);

module.exports = router;
