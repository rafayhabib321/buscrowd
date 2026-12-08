
const express = require("express");

const {
  postUpdate,
  myUpdates,
  undoUpdate
} = require("../controllers/updateController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

const router = express.Router();

// Submit crowd update
router.post("/", protect, authorizeRoles("conductor"), postUpdate);

// View own update history
router.get("/mine", protect, authorizeRoles("conductor"), myUpdates);

// Undo crowd update
router.delete("/:id", protect, authorizeRoles("conductor"), undoUpdate);

module.exports = router;
