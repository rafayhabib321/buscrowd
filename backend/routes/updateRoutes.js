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

// All routes require an authenticated conductor
router.use(protect, authorizeRoles("conductor"));

router.post("/", postUpdate);
router.get("/mine", myUpdates);
router.delete("/:id", undoUpdate);

module.exports = router;