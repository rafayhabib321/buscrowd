
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );
};

// Conductor registration
const registerConductor = async (req, res) => {
  try {
    const { name, email, password, requestedBus } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: {
          code: "MISSING_FIELDS",
          message: "Name, email and password are required."
        }
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: {
          code: "WEAK_PASSWORD",
          message: "Password must be at least 6 characters."
        }
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        error: {
          code: "EMAIL_EXISTS",
          message: "An account with this email already exists."
        }
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "conductor",
      status: "pending",
      requestedBus: requestedBus || null
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful. Your account is awaiting admin approval.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      error: {
        code: "SERVER_ERROR",
        message: "Unable to register conductor."
      }
    });
  }
};

// Login for admin and approved conductors
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: {
          code: "MISSING_FIELDS",
          message: "Email and password are required."
        }
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Incorrect email or password."
        }
      });
    }

    if (user.status === "pending") {
      return res.status(403).json({
        error: {
          code: "ACCOUNT_PENDING",
          message: "Your account is awaiting admin approval."
        }
      });
    }

    if (user.status === "disabled") {
      return res.status(403).json({
        error: {
          code: "ACCOUNT_DISABLED",
          message: "Your account has been disabled."
        }
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        assignedBus: user.assignedBus
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      error: {
        code: "SERVER_ERROR",
        message: "Unable to log in."
      }
    });
  }
};

module.exports = {
  registerConductor,
  loginUser
};
