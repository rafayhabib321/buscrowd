
const Stop = require("../models/Stop");

// Get all stops
exports.getAllStops = async (req, res) => {
  try {
    const stops = await Stop.find();
    res.status(200).json({
      stops: stops.map(stop => ({
        id: stop._id.toString(),
        name: stop.name,
        lat: stop.lat,
        lng: stop.lng
     }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create a new stop
exports.createStop = async (req, res) => {
  try {
    const { name, lat, lng } = req.body;

    const newStop = new Stop({
      name,
      lat,
      lng
    });

    const savedStop = await newStop.save();

    res.status(201).json(savedStop);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
