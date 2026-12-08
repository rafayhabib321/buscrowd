const express = require("express");
const router = express.Router();

const {
  getRoutes,
  getRoute,
  searchRoutes
} = require("../controllers/routeController");

// Search routes between two stops
router.get("/search", searchRoutes);

// Get all routes
router.get("/", getRoutes);

// Get one route by ID
router.get("/:id", getRoute);

module.exports = router;