export default class AppError extends Error {
  constructor(message, statusCode = 500, errorsOrCode = null, maybeDetails = null) {
    super(message);
    this.statusCode = statusCode;
    if (typeof errorsOrCode === "string") {
      this.code = errorsOrCode;
      this.errors = maybeDetails;
    } else {
      this.code = defaultCodeForStatus(statusCode);
      this.errors = errorsOrCode;
    }
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

function defaultCodeForStatus(status) {
  switch (status) {
    case 400:
      return "VALIDATION_ERROR";
    case 401:
      return "UNAUTHENTICATED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 422:
      return "UNPROCESSABLE_ENTITY";
    case 423:
      return "ACCOUNT_LOCKED";
    case 429:
      return "RATE_LIMITED";
    default:
      return "INTERNAL_ERROR";
  }
}
