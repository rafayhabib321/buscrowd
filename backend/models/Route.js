
const mongoose = require("mongoose");

const routeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    origin: {
      type: String,
      required: true,
      trim: true
    },

    destination: {
      type: String,
      required: true,
      trim: true
    },

    headsign: {
      type: String,
      default: ""
    },

    active: {
      type: Boolean,
      default: true
    },

    stops: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Stop"
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Route", routeSchema);
