
const express = require("express");

const {
  registerConductor,
  loginUser
} = require("../controllers/authController");

const router = express.Router();

// Conductor registration
router.post("/register", registerConductor);

// Admin and conductor login
router.post("/login", loginUser);

module.exports = router;
