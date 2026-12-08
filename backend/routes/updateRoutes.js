const express = require("express");
const router = express.Router();
const { postUpdate, myUpdates, undoUpdate } = require("../controllers/updateController");
const { protect, requireRole } = require("../middleware/authMiddleware");

// Every route here needs: logged in AND role = conductor
router.use(protect, requireRole("conductor"));

router.post("/", postUpdate);
router.get("/mine", myUpdates);
router.delete("/:id", undoUpdate);

module.exports = router;