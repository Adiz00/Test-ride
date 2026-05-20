const Joi = require('joi');

const vehicleInfoSchema = Joi.object({
  plate: Joi.string().trim().required(),
  model: Joi.string().trim().required(),
  capacity: Joi.number().integer().min(1).required(),
});

module.exports = {
  registerSchema: {
    body: Joi.object({
      name: Joi.string().trim().required(),
      email: Joi.string().email().required(),
      password: Joi.string().min(6).required(),
      role: Joi.string().valid('passenger', 'driver').required(),
      vehicleInfo: Joi.when('role', {
        is: 'driver',
        then: vehicleInfoSchema.required(),
        otherwise: Joi.forbidden(),
      }),
    }),
  },

  loginSchema: {
    body: Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required(),
    }),
  },

  requestRideSchema: {
    body: Joi.object({
      pickup: Joi.string().trim().required(),
      dropoff: Joi.string().trim().required(),
    }),
  },

  rideStatusSchema: {
    body: Joi.object({
      status: Joi.string()
        .valid('accepted', 'in-progress', 'completed', 'cancelled')
        .required(),
    }),
    params: Joi.object({
      id: Joi.string().hex().length(24).required(),
    }),
  },

  acceptRideSchema: {
    params: Joi.object({
      id: Joi.string().hex().length(24).required(),
    }),
  },

  adminRidesQuerySchema: {
    query: Joi.object({
      status: Joi.string().valid('requested', 'accepted', 'in-progress', 'completed', 'cancelled'),
      driverId: Joi.string().hex().length(24),
      startDate: Joi.date().iso(),
      endDate: Joi.date().iso(),
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
    }),
  },
};
