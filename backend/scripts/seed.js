
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, "../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Stop = require("../models/Stop");
const Route = require("../models/Route");
const Bus = require("../models/Bus");
const User = require("../models/User");

const stops = [
  { name: "Saddar", lat: 24.8607, lng: 67.01 },
  { name: "Numaish", lat: 24.8731, lng: 67.0336 },
  { name: "Nursery", lat: 24.8645, lng: 67.0636 },
  { name: "Drigh Road", lat: 24.8927, lng: 67.0866 },
  { name: "Star Gate", lat: 24.8913, lng: 67.1281 },
  { name: "Shah Faisal", lat: 24.887, lng: 67.156 },
  { name: "Malir Halt", lat: 24.8928, lng: 67.1996 },
  { name: "Tower", lat: 24.8478, lng: 67.0089 },
  { name: "Liaquatabad", lat: 24.904, lng: 67.043 },
  { name: "Nipa", lat: 24.915, lng: 67.078 },
  { name: "Gulshan Chowrangi", lat: 24.921, lng: 67.099 }
];

const routes = [
  {
    code: "R1",
    origin: "Saddar",
    destination: "Malir",
    headsign: "Towards Malir",
    stops: [
      "Saddar", "Numaish", "Nursery", "Drigh Road",
      "Star Gate", "Shah Faisal", "Malir Halt"
    ]
  },
  {
    code: "R2",
    origin: "Tower",
    destination: "Gulshan",
    headsign: "Towards Gulshan",
    stops: [
      "Tower", "Numaish", "Liaquatabad", "Nipa",
      "Gulshan Chowrangi"
    ]
  },
  {
    code: "R7",
    origin: "Saddar",
    destination: "Malir",
    headsign: "Towards Malir",
    stops: [
      "Saddar", "Numaish", "Drigh Road",
      "Shah Faisal", "Malir Halt"
    ]
  },
  {
    code: "R9",
    origin: "Saddar",
    destination: "Malir",
    headsign: "Towards Malir",
    stops: [
      "Saddar", "Nursery", "Star Gate", "Malir Halt"
    ]
  }
];

const buses = [
  { code: "BUS-101", route: "R1", direction: "Towards Malir" },
  { code: "BUS-103", route: "R1", direction: "Towards Malir" },
  { code: "BUS-207", route: "R2", direction: "Towards Gulshan" },
  { code: "BUS-212", route: "R2", direction: "Towards Gulshan" },
  { code: "BUS-715", route: "R7", direction: "Towards Malir" },
  { code: "BUS-901", route: "R9", direction: "Towards Malir" }
];

const conductors = [
  {
    name: "Ahmed Khan",
    email: "ahmed@buscrowd.demo",
    bus: "BUS-103",
    status: "approved"
  },
  {
    name: "Imran Shah",
    email: "imran@buscrowd.demo",
    bus: "BUS-101",
    status: "approved"
  },
  {
    name: "Hina Farooq",
    email: "hina@buscrowd.demo",
    bus: "BUS-207",
    status: "approved"
  },
  {
    name: "Kamran Ali",
    email: "kamran@buscrowd.demo",
    bus: "BUS-212",
    status: "approved"
  },
  {
    name: "Zain Malik",
    email: "zain@buscrowd.demo",
    bus: "BUS-715",
    status: "approved"
  },
  {
    name: "Noman Raza",
    email: "noman@buscrowd.demo",
    bus: "BUS-901",
    status: "approved"
  },
  {
    name: "Bilal Raza",
    email: "bilal@buscrowd.demo",
    bus: "BUS-207",
    status: "pending"
  },
  {
    name: "Sana Iqbal",
    email: "sana@buscrowd.demo",
    bus: "BUS-212",
    status: "pending"
  },
  {
    name: "Omar Siddiqui",
    email: "omar@buscrowd.demo",
    bus: "BUS-715",
    status: "pending"
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    // 1. Insert or update stops
    const stopIds = {};

    for (const stop of stops) {
      const savedStop = await Stop.findOneAndUpdate(
        { name: stop.name },
        { $set: stop },
        { new: true, upsert: true }
      );

      stopIds[stop.name] = savedStop._id;
    }

    console.log("Stops seeded");

    // 2. Insert or update routes
    const routeIds = {};

    for (const route of routes) {
      const savedRoute = await Route.findOneAndUpdate(
        { code: route.code },
        {
          $set: {
            code: route.code,
            origin: route.origin,
            destination: route.destination,
            headsign: route.headsign,
            active: true,
            stops: route.stops.map(name => stopIds[name])
          }
        },
        { new: true, upsert: true }
      );

      routeIds[route.code] = savedRoute._id;
    }

    console.log("Routes seeded");

    // 3. Insert or update buses
    const busIds = {};

    for (const bus of buses) {
      const savedBus = await Bus.findOneAndUpdate(
        { code: bus.code },
        {
          $set: {
            code: bus.code,
            route: routeIds[bus.route],
            direction: bus.direction
          }
        },
        { new: true, upsert: true }
      );

      busIds[bus.code] = savedBus._id;
    }

    console.log("Buses seeded");

    // 4. Create admin account
    const hashedPassword = await bcrypt.hash("demo1234", 10);

    await User.findOneAndUpdate(
      { email: "admin@buscrowd.demo" },
      {
        $set: {
          name: "BusCrowd Admin",
          email: "admin@buscrowd.demo",
          password: hashedPassword,
          role: "admin",
          status: "approved",
          assignedBus: null,
          requestedBus: null
        }
      },
      { new: true, upsert: true }
    );

    console.log("Admin account seeded");

    // 5. Create approved and pending conductors
    for (const conductor of conductors) {
      await User.findOneAndUpdate(
        { email: conductor.email },
        {
          $set: {
            name: conductor.name,
            email: conductor.email,
            password: hashedPassword,
            role: "conductor",
            status: conductor.status,
            assignedBus:
              conductor.status === "approved"
                ? busIds[conductor.bus]
                : null,
            requestedBus:
              conductor.status === "pending"
                ? busIds[conductor.bus]
                : null
          }
        },
        { new: true, upsert: true }
      );
    }

    console.log("Conductor accounts seeded");
    console.log("BusCrowd database seeding completed!");

  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
