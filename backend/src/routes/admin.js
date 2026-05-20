const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const Ride = require('../models/Ride');
const { adminRidesQuerySchema } = require('../utils/validationSchemas');

const router = express.Router();

router.use(auth);
router.use(authorize('admin'));

router.get(
  '/rides',
  validate(adminRidesQuerySchema),
  asyncHandler(async (req, res) => {
    const { status, driverId, startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (driverId) filter.driver = driverId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const total = await Ride.countDocuments(filter);
    const rides = await Ride.find(filter)
      .populate('passenger', 'name email')
      .populate('driver', 'name email vehicleInfo')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();

    return res.json({
      success: true,
      data: rides,
      meta: { page: Number(page), limit: Number(limit), total },
    });
  })
);

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const totalRides = await Ride.countDocuments();
    const avgFareResult = await Ride.aggregate([{ $group: { _id: null, avgFare: { $avg: '$fare' } } }]);
    const ridesPerStatus = await Ride.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const topDrivers = await Ride.aggregate([
      { $match: { status: 'completed', driver: { $ne: null } } },
      { $group: { _id: '$driver', completedRides: { $sum: 1 }, totalEarnings: { $sum: '$fare' } } },
      { $sort: { completedRides: -1, totalEarnings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'driverInfo',
        },
      },
      { $unwind: '$driverInfo' },
      {
        $project: {
          driverId: '$_id',
          name: '$driverInfo.name',
          email: '$driverInfo.email',
          completedRides: 1,
          totalEarnings: 1,
        },
      },
    ]);

    return res.json({
      success: true,
      data: {
        totalRides,
        avgFare: avgFareResult.length > 0 ? Number(avgFareResult[0].avgFare.toFixed(2)) : 0,
        ridesPerStatus: ridesPerStatus.reduce((acc, item) => ({ ...acc, [item._id]: item.count }), {}),
        topDrivers,
      },
    });
  })
);

module.exports = router;
