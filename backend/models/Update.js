
const mongoose = require("mongoose");

const updateSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      required: true
    },

    level: {
      type: String,
      enum: ["empty", "half", "full", "overloaded"],
      required: true
    },

    nearStop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stop",
      required: true
    },

    conductor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    undone: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Update", updateSchema);
