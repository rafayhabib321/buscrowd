
const Route = require("../models/Route");
const Bus = require("../models/Bus");
const Update = require("../models/Update");
const Stop = require("../models/Stop");

const OUTDATED_AFTER_MIN = 30;

// Format stop data for frontend
const stopView = (stop) => ({
  id: stop._id.toString(),
  name: stop.name,
  lat: stop.lat,
  lng: stop.lng
});

// Get latest crowd status of a bus
const getBusStatus = async (busId) => {
  const update = await Update.findOne({
    bus: busId,
    undone: false
  })
    .sort({ createdAt: -1 })
    .populate("nearStop", "name lat lng");

  if (!update) return null;

  return {
    level: update.level,
    nearStop: {
      id: update.nearStop._id.toString(),
      name: update.nearStop.name,
      lat: update.nearStop.lat,
      lng: update.nearStop.lng
    },
    updatedAt: update.createdAt,
    outdated:
      (Date.now() - new Date(update.createdAt).getTime()) / 60000 >
      OUTDATED_AFTER_MIN
  };
};

// Get all routes
exports.getRoutes = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();

    let filter = {};

if (q) {
  const matchingStops = await Stop.find({
    name: { $regex: q, $options: "i" }
  }).select("_id");

  const matchingStopIds = matchingStops.map((stop) => stop._id);

  filter = {
    $or: [
      { code: { $regex: q, $options: "i" } },
      { origin: { $regex: q, $options: "i" } },
      { destination: { $regex: q, $options: "i" } },
      { headsign: { $regex: q, $options: "i" } },
      { stops: { $in: matchingStopIds } }
    ]
  };
}

    const routes = await Route.find(filter);

    const result = await Promise.all(
      routes.map(async (route) => ({
        id: route._id.toString(),
        code: route.code,
        origin: route.origin,
        destination: route.destination,
        headsign: route.headsign,
        stopCount: route.stops.length,
        busCount: await Bus.countDocuments({ route: route._id }),
        active: route.active
      }))
    );

    res.json({ routes: result });
  } catch (error) {
    res.status(500).json({
      error: { code: "SERVER_ERROR", message: error.message }
    });
  }
};

// Get one route with stops and buses
exports.getRoute = async (req, res) => {
  try {
    const route = await Route.findById(req.params.id).populate("stops");

    if (!route) {
      return res.status(404).json({
        error: { code: "NOT_FOUND", message: "That route does not exist." }
      });
    }

    const buses = await Bus.find({ route: route._id });

    const busViews = await Promise.all(
      buses.map(async (bus) => ({
        id: bus._id.toString(),
        code: bus.code,
        route: route._id.toString(),
        direction: bus.direction,
        status: await getBusStatus(bus._id)
      }))
    );

    res.json({
      id: route._id.toString(),
      code: route.code,
      origin: route.origin,
      destination: route.destination,
      headsign: route.headsign,
      active: route.active,
      stops: route.stops.map(stopView),
      buses: busViews,
      serverTime: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      error: { code: "SERVER_ERROR", message: error.message }
    });
  }
};

// Search between two stops
exports.searchRoutes = async (req, res) => {
  try {
    const from = (req.query.from || "").trim();
    const to = (req.query.to || "").trim();

    if (!from || !to) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Enter both a From and a To stop."
        }
      });
    }

    const routes = await Route.find({ active: true }).populate("stops");
    const results = [];

    for (const route of routes) {
      const names = route.stops.map((stop) =>
        stop.name.toLowerCase()
      );

      const fromIndex = names.findIndex((name) =>
        name.includes(from.toLowerCase())
      );

      const toIndex = names.findIndex(
        (name, index) =>
          index > fromIndex && name.includes(to.toLowerCase())
      );

      if (fromIndex === -1 || toIndex === -1) continue;

      const buses = await Bus.find({ route: route._id });
      const busResults = [];

      for (const bus of buses) {
        const status = await getBusStatus(bus._id);

        if (status) {
          busResults.push({
            id: bus._id.toString(),
            code: bus.code,
            level: status.level,
            nearStop: status.nearStop.name,
            updatedAt: status.updatedAt,
            outdated: status.outdated
          });
        }
      }

      results.push({
        route: {
          id: route._id.toString(),
          code: route.code,
          headsign: route.headsign
        },
        stopsBetween: toIndex - fromIndex,
        buses: busResults
      });
    }

    res.json({ from, to, results });
  } catch (error) {
    res.status(500).json({
      error: { code: "SERVER_ERROR", message: error.message }
    });
  }
};
