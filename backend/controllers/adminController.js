const User = require("../models/User");
const Bus = require("../models/Bus");
const Route = require("../models/Route");
const Stop = require("../models/Stop");
const Update = require("../models/Update");

// 1. GET all conductors
exports.getConductors = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { role: "conductor" };

    if (status) filter.status = status;

    const conductors = await User.find(filter)
  .select("-password")
  .populate("assignedBus", "code")
  .populate("requestedBus", "code")
  .sort({ createdAt: -1 });

    res.json({
  conductors: conductors.map((c) => ({
    id: c._id,
    name: c.name,
    email: c.email,
    status: c.status,
    requestedBus: c.requestedBus,
    assignedBus: c.assignedBus
      ? { id: c.assignedBus._id, code: c.assignedBus.code }
      : null,
    createdAt: c.createdAt
  }))
});
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};

// 2. PATCH approve/reject conductor
exports.updateConductor = async (req, res) => {
  try {
    const { status, assignedBus } = req.body;

    if (!["approved", "pending", "disabled", "rejected"].includes(status)) {
      return res.status(400).json({
        error: { message: "Invalid conductor status" }
      });
    }

    const conductor = await User.findOne({
      _id: req.params.id,
      role: "conductor"
    });

    if (!conductor) {
      return res.status(404).json({
        error: { message: "Conductor not found" }
      });
    }

    if (status === "approved" && assignedBus) {
  const bus = await Bus.findById(assignedBus);

  if (!bus) {
    return res.status(404).json({
      error: { message: "Bus not found" }
    });
  }

  const alreadyAssigned = await User.findOne({
    _id: { $ne: conductor._id },
    role: "conductor",
    status: "approved",
    assignedBus: assignedBus
  });

  if (alreadyAssigned) {
    return res.status(400).json({
      error: { message: "This bus is already assigned to another conductor." }
    });
  }

  conductor.assignedBus = assignedBus;
}

    conductor.status = status;
    await conductor.save();

    res.json({
      id: conductor._id,
      name: conductor.name,
      email: conductor.email,
      status: conductor.status,
      assignedBus: conductor.assignedBus
    });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};

// 3. GET dashboard statistics
exports.getStats = async (req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const [activeBuses, updatesToday, pendingConductors, totalBuses, latest] =
      await Promise.all([
        Bus.countDocuments(),
        Update.countDocuments({ createdAt: { $gte: start }, undone: false }),
        User.countDocuments({ role: "conductor", status: "pending" }),
        Bus.countDocuments(),
        Update.find({ undone: false }).sort({ createdAt: -1 }).populate("bus")
      ]);

    const crowding = {
      empty: 0, half: 0, full: 0, overloaded: 0, outdated: 0
    };

    const seen = new Set();
    for (const update of latest) {
      const busId = update.bus?._id?.toString();
      if (!busId || seen.has(busId)) continue;
      seen.add(busId);

      const age = (Date.now() - new Date(update.createdAt)) / 60000;
      if (age > 45) crowding.outdated++;
      else if (crowding[update.level] !== undefined) crowding[update.level]++;
    }

    crowding.outdated += totalBuses - seen.size;

    res.json({
      activeBuses,
      updatesToday,
      pendingConductors,
      flaggedCount: crowding.outdated,
      crowding
    });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};

// 4. GET flagged buses (no update in 45 minutes)
exports.getFlagged = async (req, res) => {
  try {
    const buses = await Bus.find().populate("route", "code origin destination");
    const flagged = [];

    for (const bus of buses) {
      const update = await Update.findOne({
        bus: bus._id,
        undone: false
      }).sort({ createdAt: -1 }).populate("nearStop", "name");

      if (!update || Date.now() - new Date(update.createdAt).getTime() > 45 * 60000) {
        flagged.push({
          id: bus._id,
          bus: bus.code,
          route: bus.route?.code || "",
          reason: "NO_UPDATE_45_MIN",
          lastUpdate: update?.createdAt || null
        });
      }
    }

    res.json({ flagged });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};

// 5. GET update history
exports.getUpdates = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const updates = await Update.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("bus", "code")
      .populate("conductor", "name")
      .populate("nearStop", "name");

    res.json({
      updates: updates.map((u) => ({
        id: u._id,
        bus: u.bus?.code || "",
        conductor: u.conductor?.name || "",
        level: u.level,
        nearStop: u.nearStop?.name || "",
        createdAt: u.createdAt
      })),
      page: 1,
      total: await Update.countDocuments()
    });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};

// 6. POST create stop
exports.createStop = async (req, res) => {
  try {
    const { name, lat, lng } = req.body;
    if (!name || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
      return res.status(400).json({
        error: { message: "Valid name, latitude and longitude are required" }
      });
    }

    const stop = await Stop.create({
      name: name.trim(),
      lat: Number(lat),
      lng: Number(lng)
    });

    res.status(201).json({
      id: stop._id,
      name: stop.name,
      lat: stop.lat,
      lng: stop.lng
    });
  } catch (error) {
    res.status(400).json({ error: { message: error.message } });
  }
};

// 7. POST create route
exports.createRoute = async (req, res) => {
  try {
    const { code, origin, destination, headsign, stops, active } = req.body;

    if (!code || !origin || !destination) {
      return res.status(400).json({
        error: { message: "Code, origin and destination are required" }
      });
    }

    const route = await Route.create({
      code, origin, destination,
      headsign: headsign || "",
      stops: stops || [],
      active: active !== false
    });

    res.status(201).json({
      id: route._id,
      code: route.code,
      origin: route.origin,
      destination: route.destination,
      headsign: route.headsign,
      active: route.active
    });
  } catch (error) {
    res.status(400).json({ error: { message: error.message } });
  }
};

// 8. PUT update route
exports.updateRoute = async (req, res) => {
  try {
    const route = await Route.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!route) {
      return res.status(404).json({
        error: { message: "Route not found" }
      });
    }

    res.json({
      id: route._id,
      code: route.code,
      origin: route.origin,
      destination: route.destination,
      headsign: route.headsign,
      active: route.active
    });
  } catch (error) {
    res.status(400).json({ error: { message: error.message } });
  }
};

// 9. DELETE route
exports.deleteRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);

    if (!route) {
      return res.status(404).json({
        error: { message: "Route not found" }
      });
    }

    const buses = await Bus.countDocuments({ route: route._id });
    if (buses > 0) {
      return res.status(409).json({
        error: { message: "Remove or reassign buses before deleting this route" }
      });
    }

    await route.deleteOne();
    res.json({ success: true, message: "Route deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
};


// 10. POST create bus
exports.createBus = async (req, res) => {
  try {
    const { code, route, direction } = req.body;

    if (!code || !route || !direction) {
      return res.status(400).json({
        error: { message: "Code, route and direction are required" }
      });
    }

    const cleanCode = code.trim();

    // Check whether bus code already exists
    const existingBus = await Bus.findOne({ code: cleanCode });

    if (existingBus) {
      return res.status(409).json({
        error: {
          message: "This bus code already exists. Please choose a different bus code."
        }
      });
    }

    const routeExists = await Route.findById(route);

    if (!routeExists) {
      return res.status(404).json({
        error: { message: "Route not found" }
      });
    }

    const bus = await Bus.create({
      code: cleanCode,
      route,
      direction
    });

    res.status(201).json({
      id: bus._id,
      code: bus.code,
      route: bus.route,
      direction: bus.direction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: {
          message: "This bus code already exists. Please choose a different bus code."
        }
      });
    }

    res.status(400).json({
      error: { message: error.message }
    });
  }
};

