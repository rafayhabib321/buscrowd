
const express = require("express");
const router = express.Router();

const {
  getConductors,
  updateConductor,
  getStats,
  getFlagged,
  getUpdates,
  createStop,
  createRoute,
  updateRoute,
  deleteRoute,
  createBus
} = require("../controllers/adminController");

const { protect, requireRole } = require("../middleware/authMiddleware");

router.use(protect, requireRole("admin"));

router.get("/conductors", getConductors);
router.patch("/conductors/:id", updateConductor);
router.get("/stats", getStats);
router.get("/flagged", getFlagged);
router.get("/updates", getUpdates);
router.post("/stops", createStop);
router.post("/routes", createRoute);
router.put("/routes/:id", updateRoute);
router.delete("/routes/:id", deleteRoute);
router.post("/buses", createBus);

module.exports = router;
