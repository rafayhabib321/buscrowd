
const Update = require("../models/Update");
const Bus = require("../models/Bus");
const Stop = require("../models/Stop");

// Submit a crowd update
const postUpdate = async (req, res) => {
  try {
    const { bus, level, nearStop } = req.body;

    const fields = {};

    if (!["empty", "half", "full", "overloaded"].includes(level)) {
      fields.level = "Pick a crowd level.";
    }

    if (!nearStop) {
      fields.nearStop = "Pick the stop the bus is near.";
    }

    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Check the highlighted fields.",
          fields
        }
      });
    }

    if (!req.user.assignedBus ||
        req.user.assignedBus.toString() !== bus) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: "You can only update your assigned bus."
        }
      });
    }

    const [busExists, stop] = await Promise.all([
      Bus.findById(bus),
      Stop.findById(nearStop)
    ]);

    if (!busExists || !stop) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid bus or stop."
        }
      });
    }

    const update = await Update.create({
      bus,
      level,
      nearStop,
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
        update.createdAt.getTime() + 60 * 1000
      ).toISOString()
    });

  } catch (error) {
    console.error("Post update error:", error.message);

    return res.status(500).json({
      error: {
        code: "SERVER_ERROR",
        message: "Unable to submit crowd update."
      }
    });
  }
};

// Get logged-in conductor's update history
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

    return res.status(500).json({
      error: {
        code: "SERVER_ERROR",
        message: "Unable to fetch update history."
      }
    });
  }
};

// Undo a crowd update within 60 seconds
const undoUpdate = async (req, res) => {
  try {
    const update = await Update.findOne({
      _id: req.params.id,
      conductor: req.user._id
    });

    if (!update) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: "That update does not exist."
        }
      });
    }

    if (Date.now() - update.createdAt.getTime() > 60 * 1000) {
      return res.status(410).json({
        error: {
          code: "UNDO_EXPIRED",
          message: "Undo is only possible within 60 seconds."
        }
      });
    }

    if (update.undone) {
      return res.status(410).json({
        error: {
          code: "UNDO_EXPIRED",
          message: "This update has already been undone."
        }
      });
    }

    update.undone = true;
    await update.save();

    return res.status(204).send();

  } catch (error) {
    console.error("Undo update error:", error.message);

    return res.status(500).json({
      error: {
        code: "SERVER_ERROR",
        message: "Unable to undo update."
      }
    });
  }
};

module.exports = {
  postUpdate,
  myUpdates,
  undoUpdate
};
