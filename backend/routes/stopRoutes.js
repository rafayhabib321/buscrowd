
const express = require("express");
const router = express.Router();

const {
  getAllStops,
  createStop
} = require("../controllers/stopController");

// Get all stops
router.get("/", getAllStops);

// Create a new stop
router.post("/", createStop);

module.exports = router;
