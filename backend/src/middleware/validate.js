const Joi = require('joi');

module.exports = function validate(schemas) {
  return (req, res, next) => {
    const validationTargets = ['body', 'params', 'query'];
    const details = [];

    validationTargets.forEach((target) => {
      if (!schemas[target]) {
        return;
      }

      const { error } = schemas[target].validate(req[target], { abortEarly: false, allowUnknown: false });
      if (error) {
        details.push(...error.details.map((detail) => ({ path: detail.path.join('.'), message: detail.message })));
      }
    });

    if (details.length > 0) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details,
      });
    }

    return next();
  };
};
