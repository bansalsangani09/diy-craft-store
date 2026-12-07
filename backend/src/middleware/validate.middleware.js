import AppError from "../utils/AppError.js";

export function validateBody(validatorFn) {
  return (req, _res, next) => {
    const errors = validatorFn(req.body || {});
    if (errors.length > 0) {
      return next(new AppError("Request validation failed", 400, errors));
    }
    next();
  };
}
