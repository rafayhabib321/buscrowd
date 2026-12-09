
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Bus = require("../models/Bus");

// Consistent error response for the frontend
const sendError = (res, status, code, message, fields) =>
  res.status(status).json({
    error: { code, message, fields }
  });

// Return public user information (never the password)
const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  assignedBus: user.assignedBus
    ? {
        id: user.assignedBus._id.toString(),
        code: user.assignedBus.code,
        route: user.assignedBus.route.toString(),
        direction: user.assignedBus.direction
      }
    : null
});

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, busCode } = req.body;

    const fields = {};

    if (!name || !name.trim()) {
      fields.name = "Enter your name.";
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      fields.email = "Enter a valid email.";
    }

    if (!password || password.length < 6) {
      fields.password = "Password must be at least 6 characters.";
    }

    if (Object.keys(fields).length) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "Check the highlighted fields.",
        fields
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    if (await User.findOne({ email: cleanEmail })) {
      return sendError(
        res,
        409,
        "EMAIL_EXISTS",
        "An account with this email already exists."
      );
    }

    // Convert bus code into MongoDB Bus ID
    let requestedBus = null;

    if (busCode && busCode.trim()) {
      const bus = await Bus.findOne({
        code: busCode.trim().toUpperCase()
      });

      if (!bus) {
        return sendError(
          res,
          400,
          "VALIDATION_ERROR",
          "Invalid bus code.",
          { busCode: "That bus code does not exist." }
        );
      }

      requestedBus = bus._id;
    }

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: await bcrypt.hash(password, 10),
      role: "conductor",
      status: "pending",
      requestedBus
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful. Your account is awaiting admin approval.",
      user: publicUser(user)
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return sendError(
      res,
      500,
      "SERVER_ERROR",
      "Unable to register conductor."
    );
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        "Enter your email and password."
      );
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).populate("assignedBus", "_id code route");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return sendError(
        res,
        401,
        "UNAUTHORIZED",
        "Incorrect email or password."
      );
    }

    if (user.status === "pending") {
      return sendError(
        res,
        403,
        "ACCOUNT_PENDING",
        "Your account is awaiting admin approval."
      );
    }

    if (user.status === "disabled") {
      return sendError(
        res,
        403,
        "ACCOUNT_DISABLED",
        "This account has been disabled."
      );
    }

    if (user.status !== "approved") {
      return sendError(
        res,
        403,
        "FORBIDDEN",
        "This account is not active."
      );
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: publicUser(user)
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return sendError(
      res,
      500,
      "SERVER_ERROR",
      "Unable to log in."
    );
  }
};

// GET /api/auth/me
const me = async (req, res) => {
  return res.status(200).json({
    user: publicUser(req.user)
  });
};

module.exports = {
  register,
  login,
  me
};
