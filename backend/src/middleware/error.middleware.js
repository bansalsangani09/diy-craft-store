export function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
    error: {
      code: "NOT_FOUND",
      message: `Route not found: ${req.originalUrl}`,
    },
    requestId: req.requestId || null,
  });
}

export function errorHandler(error, req, res, _next) {
  let statusCode = error.statusCode || 500;
  let code = error.code || "INTERNAL_ERROR";
  let message = error.message || "Internal server error";
  let details = error.errors || undefined;

  if (error.name === "CastError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = `Invalid identifier for ${error.path}`;
  } else if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyPattern || {})[0] || "field";
    code = field === "sku" ? "DUPLICATE_SKU" : field === "slug" ? "DUPLICATE_SLUG" : "CONFLICT";
    message = `A record with that ${field} already exists`;
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = Object.values(error.errors).map((err) => ({
      field: err.path,
      message: err.message,
    }));
  } else if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
    statusCode = 401;
    code = "UNAUTHENTICATED";
    message = "Invalid or expired authentication token";
  }

  if (statusCode >= 500) {
    console.error(`[${req.requestId || "no-req-id"}]`,statusCode,code);
    if (process.env.NODE_ENV === "production") {
      message = "Internal server error";
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    ...(details ? { errors: details } : {}),
    requestId: req.requestId || null,
  });
}
