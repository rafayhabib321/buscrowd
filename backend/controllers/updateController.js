
const mongoose = require("mongoose");
const Update = require("../models/Update");
const Stop = require("../models/Stop");

const UNDO_WINDOW_SEC = 60;
const LEVELS = ["empty", "half", "full", "overloaded"];

const sendError = (res, status, code, message, fields) =>
  res.status(status).json({
    error: { code, message, fields }
  });

// POST /api/updates
const postUpdate = async (req, res) => {
  try {
    const { bus, level, nearStop } = req.body;

    const fields = {};

    if (!LEVELS.includes(level)) {
      fields.level = "Pick a crowd level.";
    }

    if (!nearStop || !mongoose.isValidObjectId(nearStop)) {
      fields.nearStop = "Pick the stop the bus is near.";
    }

    if (!bus || !mongoose.isValidObjectId(bus)) {
      fields.bus = "Invalid bus.";
    }

    if (Object.keys(fields).length) {
      return sendError(
        res, 400, "VALIDATION_ERROR",
        "Check the highlighted fields.", fields
      );
    }

    // Only update the conductor's assigned bus
    if (
      !req.user.assignedBus ||
      String(req.user.assignedBus) !== String(bus)
    ) {
      return sendError(
        res, 403, "FORBIDDEN",
        "You can only update your assigned bus."
      );
    }

    const stop = await Stop.findById(nearStop);

    if (!stop) {
      return sendError(
        res, 400, "VALIDATION_ERROR",
        "Invalid stop."
      );
    }

    const update = await Update.create({
      bus: req.user.assignedBus,
      level,
      nearStop: stop._id,
      conductor: req.user._id
    });

    return res.status(201).json({
      id: update._id,
      bus: update.bus,
      level: update.level,
      nearStop: {
        id: stop._id,
        name: stop.name
      },
      createdAt: update.createdAt,
      undoUntil: new Date(
        update.createdAt.getTime() + UNDO_WINDOW_SEC * 1000
      ).toISOString()
    });

  } catch (error) {
    console.error("Post update error:", error.message);

    return sendError(
      res, 500, "SERVER_ERROR",
      "Unable to submit crowd update."
    );
  }
};

// GET /api/updates/mine
const myUpdates = async (req, res) => {
  try {
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const updates = await Update.find({
      conductor: req.user._id
    })
      .populate("nearStop", "name")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      updates: updates.map((update) => ({
        id: update._id,
        level: update.level,
        nearStop: update.nearStop?.name || "Unknown stop",
        createdAt: update.createdAt,
        undone: update.undone
      }))
    });

  } catch (error) {
    console.error("My updates error:", error.message);

    return sendError(
      res, 500, "SERVER_ERROR",
      "Unable to fetch update history."
    );
  }
};

// DELETE /api/updates/:id
const undoUpdate = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(
        res, 404, "NOT_FOUND",
        "That update does not exist."
      );
    }

    const update = await Update.findOne({
      _id: id,
      conductor: req.user._id
    });

    if (!update) {
      return sendError(
        res, 404, "NOT_FOUND",
        "That update does not exist."
      );
    }

    if (update.undone) {
      return sendError(
        res, 410, "UNDO_EXPIRED",
        "This update has already been undone."
      );
    }

    const ageSeconds =
      (Date.now() - update.createdAt.getTime()) / 1000;

    if (ageSeconds > UNDO_WINDOW_SEC) {
      return sendError(
        res, 410, "UNDO_EXPIRED",
        "Undo is only possible within 60 seconds."
      );
    }

    update.undone = true;
    await update.save();

    return res.status(204).send();

  } catch (error) {
    console.error("Undo update error:", error.message);

    return sendError(
      res, 500, "SERVER_ERROR",
      "Unable to undo update."
    );
  }
};

module.exports = {
  postUpdate,
  myUpdates,
  undoUpdate
};

