import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { parseCookies, verifyAccessToken } from "../utils/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";
  const cookies = parseCookies(req.headers.cookie);

  let token = "";
  if (authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (cookies.accessToken) {
    token = cookies.accessToken;
  }

  if (!token) {
    throw new AppError("Authentication required", 401);
  }

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.sub).select("-password");
  if (!user || !user.isActive) {
    throw new AppError("Account no longer active or not found", 401);
  }

  req.user = user;
  next();
});

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action", 403));
    }
    next();
  };
}
