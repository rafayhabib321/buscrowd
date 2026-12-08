const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Bus = require("../models/Bus");

// Error format the frontend expects: { error: { code, message } }
const sendError = (res, status, code, message, fields) =>
  res.status(status).json({ error: { code, message, fields } });

// What we send back about a user (never the password)
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  status: u.status,
  assignedBus: u.assignedBus,
});

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, "VALIDATION_ERROR", "Enter your email and password.");
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return sendError(res, 401, "UNAUTHORIZED", "Wrong email or password.");
    }

    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
      return sendError(res, 401, "UNAUTHORIZED", "Wrong email or password.");
    }

    if (user.status === "pending") {
      return sendError(res, 403, "FORBIDDEN", "Your account is waiting for an admin to approve it.");
    }
    if (user.status !== "approved") {
      return sendError(res, 403, "FORBIDDEN", "This account is not active. Contact an admin.");
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({ token, user: publicUser(user) });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    sendError(res, 500, "SERVER_ERROR", "The server had a problem. Please try again.");
  }
};

// POST /api/auth/register  (conductor asks for an account, saved as pending)
exports.register = async (req, res) => {
  try {
    const { name, email, password, busCode } = req.body;

    const fields = {};
    if (!name || !name.trim()) fields.name = "Enter your name.";
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) fields.email = "Enter a valid email.";
    if (!password || password.length < 6) fields.password = "Use at least 6 characters.";
    if (Object.keys(fields).length) {
      return sendError(res, 400, "VALIDATION_ERROR", "Check the highlighted fields.", fields);
    }

    const cleanEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: cleanEmail })) {
      return sendError(res, 409, "CONFLICT", "That email is already registered.");
    }

    // The conductor types a bus code like BUS-207; we store the bus id.
    let requestedBus = null;
    if (busCode && busCode.trim()) {
      const bus = await Bus.findOne({ code: busCode.trim().toUpperCase() });
      if (!bus) {
        return sendError(res, 400, "VALIDATION_ERROR", "Check the highlighted fields.", {
          busCode: "That bus code does not exist.",
        });
      }
      requestedBus = bus._id;
    }

    await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: await bcrypt.hash(password, 10),
      role: "conductor",   // nobody can register as admin
      status: "pending",
      requestedBus,
    });

    res.status(201).json({ message: "Request received. An admin must approve your account." });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    sendError(res, 500, "SERVER_ERROR", "The server had a problem. Please try again.");
  }
};

// GET /api/auth/me  (any logged-in user; handy for testing the guard)
exports.me = async (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};