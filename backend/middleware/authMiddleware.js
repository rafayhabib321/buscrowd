const jwt = require("jsonwebtoken");
const User = require("../models/User");

const sendError = (res, status, code, message) =>
  res.status(status).json({
    error: { code, message }
  });

// Verify JWT and load the current user
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return sendError(res, 401, "UNAUTHORIZED", "User no longer exists.");
    }

    if (user.status !== "approved") {
      return sendError(res, 403, "ACCOUNT_NOT_APPROVED", "Your account is not approved.");
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 401, "INVALID_TOKEN", "Invalid or expired token.");
  }
};

// Restrict access based on user role
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, 403, "FORBIDDEN", "You do not have permission to access this resource.");
    }

    next();
  };
};

// Compatibility with the other branch's naming
const requireRole = (role) => authorizeRoles(role);

module.exports = {
  protect,
  authorizeRoles,
  requireRole
};