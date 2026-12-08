const jwt = require("jsonwebtoken");
const User = require("../models/User");

const sendError = (res, status, code, message) =>
  res.status(status).json({ error: { code, message } });

// Guard 1: is the person logged in?
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Load the user fresh, so a disabled account stops working immediately
    const user = await User.findById(decoded.id);
    if (!user || user.status !== "approved") {
      return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
    }

    req.user = user;
    next();
  } catch (error) {
    sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
  }
};

// Guard 2: does the person have the right role?
// Use it like: requireRole("conductor")
exports.requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    return sendError(res, 403, "FORBIDDEN", "You do not have access to this.");
  }
  next();
};