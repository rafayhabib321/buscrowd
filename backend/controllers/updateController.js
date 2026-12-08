const mongoose = require("mongoose");
const Update = require("../models/Update");
const Stop = require("../models/Stop");

const UNDO_WINDOW_SEC = 60;
const LEVELS = ["empty", "half", "full", "overloaded"];

const sendError = (res, status, code, message, fields) =>
  res.status(status).json({ error: { code, message, fields } });

// POST /api/updates   (approved conductor, only for their assigned bus)
exports.postUpdate = async (req, res) => {
  try {
    const { bus, level, nearStop } = req.body;

    // 1. Validate the input
    const fields = {};
    if (!LEVELS.includes(level)) fields.level = "Pick a crowd level.";
    if (!nearStop || !mongoose.isValidObjectId(nearStop)) {
      fields.nearStop = "Pick the stop the bus is near.";
    }
    if (Object.keys(fields).length) {
      return sendError(res, 400, "VALIDATION_ERROR", "Check the highlighted fields.", fields);
    }

    const stop = await Stop.findById(nearStop);
    if (!stop) {
      return sendError(res, 400, "VALIDATION_ERROR", "Check the highlighted fields.", {
        nearStop: "Pick the stop the bus is near.",
      });
    }

    // 2. A conductor may only update their own assigned bus
    if (!req.user.assignedBus || String(req.user.assignedBus) !== String(bus)) {
      return sendError(res, 403, "FORBIDDEN", "You can only update your assigned bus.");
    }

    // 3. Save. The server sets the time (createdAt), never the client.
    const update = await Update.create({
      bus: req.user.assignedBus,
      level,
      nearStop: stop._id,
      conductor: req.user._id,
    });

    res.status(201).json({
      id: update._id,
      bus: update.bus,
      level: update.level,
      nearStop: { id: stop._id, name: stop.name },
      createdAt: update.createdAt,
      undoUntil: new Date(update.createdAt.getTime() + UNDO_WINDOW_SEC * 1000),
    });
  } catch (error) {
    sendError(res, 500, "SERVER_ERROR", "The server had a problem. Please try again.");
  }
};

// GET /api/updates/mine?limit=20   (this conductor's own history, newest first)
exports.myUpdates = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);

    const updates = await Update.find({ conductor: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("nearStop", "name");

    res.status(200).json({
      updates: updates.map((u) => ({
        id: u._id,
        level: u.level,
        nearStop: u.nearStop ? u.nearStop.name : "Unknown stop",
        createdAt: u.createdAt,
        undone: u.undone,
      })),
    });
  } catch (error) {
    sendError(res, 500, "SERVER_ERROR", "The server had a problem. Please try again.");
  }
};

// DELETE /api/updates/:id   (undo, only within 60 seconds)
exports.undoUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 404, "NOT_FOUND", "That update does not exist.");
    }

    // Only the conductor's own update can be found here
    const update = await Update.findOne({ _id: id, conductor: req.user._id });
    if (!update) {
      return sendError(res, 404, "NOT_FOUND", "That update does not exist.");
    }

    const ageSeconds = (Date.now() - update.createdAt.getTime()) / 1000;
    if (ageSeconds > UNDO_WINDOW_SEC) {
      return sendError(res, 410, "UNDO_EXPIRED", "Undo is only possible within 60 seconds.");
    }

    // We keep the record but mark it undone (updates are append-only)
    update.undone = true;
    await update.save();

    res.status(204).send();
  } catch (error) {
    sendError(res, 500, "SERVER_ERROR", "The server had a problem. Please try again.");
  }
};