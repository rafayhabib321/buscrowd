
const express = require("express");
const router = express.Router();

const {
  getRoutes,
  getRoute,
  searchRoutes
} = require("../controllers/routeController");

router.get("/", getRoutes);
router.get("/search", searchRoutes);
router.get("/:id", getRoute);

module.exports = router;
