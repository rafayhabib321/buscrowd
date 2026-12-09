
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["admin", "conductor"],
      required: true
    },

    status: {
      type: String,
      enum: ["approved", "pending", "disabled", "rejected"],
      default: "pending"
    },

    assignedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      default: null
    },

    requestedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bus",
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
